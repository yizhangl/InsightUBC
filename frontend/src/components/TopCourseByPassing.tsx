import { Bar } from "react-chartjs-2";
import { useEffect, useState, memo, useReducer } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);
const SERVER_HOST = "http://localhost:4321";

function TopCourseByPassing({ datasetId, department }: { datasetId: string; department: string }) {
	const [courses, setCourses] = useState<Array<string>>([]);
	const [passings, setPassings] = useState<Array<number>>([]);
	const [, forceUpdate] = useReducer((x) => x + 1, 0);

	useEffect(() => {
		window.addEventListener("resize", forceUpdate);
		return () => {
			window.removeEventListener("resize", forceUpdate);
		};
	}, []);

	useEffect(() => {
		const query = {
			WHERE: {
				IS: {
					[`${datasetId}_dept`]: department,
				},
			},
			OPTIONS: {
				COLUMNS: [`${datasetId}_id`, "overallPass"],
				ORDER: {
					dir: "DOWN",
					keys: ["overallPass", `${datasetId}_id`],
				},
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_id`],
				APPLY: [
					{
						overallPass: {
							AVG: `${datasetId}_pass`,
						},
					},
				],
			},
		};

		fetch(`${SERVER_HOST}/query`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify(query),
		})
			.then(async (res) => {
				if (!res.ok) throw new Error((await res.json()).error);
				return res.json();
			})
			.then((data) => {
				setCourses(data.result.map((row: { [key: string]: string }) => row[`${datasetId}_id`]));
				setPassings(data.result.map((row: { [key: string]: number }) => row["overallPass"]));
			});
	}, [datasetId, department, setCourses, setPassings]);

	/// https://www.chartjs.org/docs/latest/
	const options = {
		indexAxis: "y" as const,
		barThickness: 30,
		aspectRatio: courses.length ? (10 / courses.length > 1.5 ? 1.5 : 10 / courses.length) : 1.5,
		scales: {
			x: {
				min: 0,
				max: 100,
				ticks: {
					color: "white",
				},
			},
			y: {
				ticks: {
					color: "white",
					font: {
						size: 20,
					},
				},
			},
		},
	};

	const data = {
		labels: courses,
		datasets: [
			{
				label: "Overall Passing Average Number",
				data: passings,
				backgroundColor: "rgba(255, 99, 132, 0.2)",
				borderColor: "rgb(255, 99, 132)",
				xAxisID: "Average Passing Number",
				yAxisID: "Course Number",
			},
		],
	};

	return <Bar options={options} data={data} key={Date.now()} onResize={forceUpdate} />;
}

const Memoized = memo(TopCourseByPassing);
export default Memoized;
