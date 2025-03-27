import { Stack } from "@chakra-ui/react";
import { useState, useEffect } from "react";
import Select from "react-select";
import AvgOverYears from "./AvgOverYears";
import TopCourse from "./TopCourse";
import TopProf from "./TopProf";

const SERVER_HOST = "http://localhost:4321";

function Insight({ datasetId }: { datasetId: string }) {
	const [selectedInsight, setSelectedInsight] = useState({
		value: "top-course",
		label: "Top courses for a department by average",
	});
	const [selectedDepartment, setSelectedDepartment] = useState<{ value: string; label: string } | null>(null);
	const [selectedCourse, setSelectedCourse] = useState<{ value: string; label: string } | null>(null);

	const insightOptions = [
		{ value: "top-course", label: "Top courses for a department by average" },
		{ value: "top-prof", label: "Top Professors for a course by average" },
		{ value: "grade-dist", label: "Average of a course over the years" },
	];

	// https://www.npmjs.com/package/react-native-dropdown-select-list
	return (
		<Stack marginTop="10px">
			<Select options={insightOptions} value={selectedInsight} onChange={(option) => setSelectedInsight(option!)} />
			{selectedInsight.value === "top-course" ? (
				<>
					<DepartmentSelector
						datasetId={datasetId}
						selectedDepartment={selectedDepartment}
						setSelectedDepartment={setSelectedDepartment}
					/>
					<TopCourse datasetId={datasetId} department={selectedDepartment?.value || ""} />
				</>
			) : selectedInsight.value === "top-prof" ? (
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
			) : selectedInsight.value === "grade-dist" ? (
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

export default Insight;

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
