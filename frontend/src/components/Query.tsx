import { Stack } from "@chakra-ui/react";
import { useState, useEffect } from "react";
import Select from "react-select";
import AvgOverYears from "./AvgOverYears";
import TopCourseByPassing from "./TopCourseByPassing";
import TopProf from "./TopProfByPassing";

const SERVER_HOST = "http://localhost:4321";

function Query({ datasetId }: { datasetId: string }) {
	const [selectedQuery, setSelectedQuery] = useState({
		value: "top-course",
		label: "Highest Average Pass Rates by Department Courses",
	});

	const QueryOptions = [
		{ value: "top-course", label: "Highest Average Pass Rates by Department Courses" },
		{ value: "top-prof", label: "Highest Professor by Passing Number" },
		{ value: "grade-dist", label: "Average of a course over the years" },
	];

	const [selectedDepartment, setSelectedDepartment] = useState<{ value: string; label: string } | null>(null);
	const [selectedCourse, setSelectedCourse] = useState<{ value: string; label: string } | null>(null);

/// https://react-select.com/home
	return (
		<Stack marginTop="10px">
			<Select options={QueryOptions} value={selectedQuery} onChange={(option) => setSelectedQuery(option!)} />
			{selectedQuery.value === "top-course" ? (
				<>
					<DepartmentSelector
						datasetId={datasetId}
						selectedDepartment={selectedDepartment}
						setSelectedDepartment={setSelectedDepartment}
					/>
					<TopCourseByPassing datasetId={datasetId} department={selectedDepartment?.value || ""} />
				</>
			) : selectedQuery.value === "top-prof" ? (
				<>
					<DepartmentSelector
						datasetId={datasetId}
						selectedDepartment={selectedDepartment}
						setSelectedDepartment={setSelectedDepartment}
					/>
					<CourseSelector
						datasetId={datasetId}
						department={selectedDepartment?.value || ""}
						selectedCourse={selectedCourse}
						setSelectedCourse={setSelectedCourse}
					/>
					<TopProf
						datasetId={datasetId}
						department={selectedDepartment?.value || ""}
						course={selectedCourse?.value || ""}
					/>
				</>
			) : selectedQuery.value === "grade-dist" ? (
				<>
					<DepartmentSelector
						datasetId={datasetId}
						selectedDepartment={selectedDepartment}
						setSelectedDepartment={setSelectedDepartment}
					/>
					<CourseSelector
						datasetId={datasetId}
						department={selectedDepartment?.value || ""}
						selectedCourse={selectedCourse}
						setSelectedCourse={setSelectedCourse}
					/>
					<AvgOverYears
						datasetId={datasetId}
						department={selectedDepartment?.value || ""}
						course={selectedCourse?.value || ""}
					/>
				</>
			) : null}
		</Stack>
	);
}

export default Query;

function DepartmentSelector({
	datasetId,
	selectedDepartment,
	setSelectedDepartment,
}: {
	datasetId: string;
	selectedDepartment: any;
	setSelectedDepartment: any;
}) {
	const [departments, setDepartments] = useState<{ value: string; label: string }[]>([]);

	useEffect(() => {
		fetch(`${SERVER_HOST}/query`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				WHERE: {},
				OPTIONS: { COLUMNS: [`${datasetId}_dept`] },
				TRANSFORMATIONS: { GROUP: [`${datasetId}_dept`], APPLY: [] },
			}),
		})
			.then((res) => res.json())
			.then((data) =>
				setDepartments(
					data.result.map((row: any) => ({
						value: row[`${datasetId}_dept`],
						label: row[`${datasetId}_dept`].toUpperCase(),
					}))
				)
			);
	}, [datasetId]);

	return (
		<Select
			options={departments}
			value={selectedDepartment}
			onChange={setSelectedDepartment}
			placeholder="Select a department"
		/>
	);
}

function CourseSelector({
	datasetId,
	department,
	selectedCourse,
	setSelectedCourse,
}: {
	datasetId: string;
	department: string;
	selectedCourse: any;
	setSelectedCourse: any;
}) {
	const [courses, setCourses] = useState<{ value: string; label: string }[]>([]);

	useEffect(() => {
		if (!department) return;
		fetch(`${SERVER_HOST}/query`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				WHERE: { IS: { [`${datasetId}_dept`]: department } },
				OPTIONS: { COLUMNS: [`${datasetId}_id`] },
				TRANSFORMATIONS: { GROUP: [`${datasetId}_id`], APPLY: [] },
			}),
		})
			.then((res) => res.json())
			.then((data) =>
				setCourses(
					data.result.map((row: any) => ({
						value: row[`${datasetId}_id`],
						label: row[`${datasetId}_id`],
					}))
				)
			);
	}, [datasetId, department]);

	return (
		<Select
			options={courses}
			value={selectedCourse}
			onChange={setSelectedCourse}
			placeholder="Select a course"
			isDisabled={!department}
		/>
	);
}
