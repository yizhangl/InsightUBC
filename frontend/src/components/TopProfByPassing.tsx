import { Bar } from "react-chartjs-2";
import { useEffect, useState, memo, useReducer } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

const SERVER_HOST = "http://localhost:4321";

function titleCase(str: string) {
	const splitStr = str.toLowerCase().split(" ");
	for (let i = 0; i < splitStr.length; i++) {
		splitStr[i] = splitStr[i].charAt(0).toUpperCase() + splitStr[i].substring(1);
	}
	return splitStr.join(" ");
}

function TopProfByPassing({ datasetId, department, course }: { datasetId: string; department: string; course: string }) {
	const [profs, setProfs] = useState<Array<string>>([]);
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
				AND: [
					{
						IS: {
							[`${datasetId}_dept`]: department,
						},
					},
					{
						IS: {
							[`${datasetId}_id`]: course,
						},
					},
				],
			},
			OPTIONS: {
				COLUMNS: [`${datasetId}_instructor`, "overallPass"],
				ORDER: {
					dir: "DOWN",
					keys: ["overallPass", `${datasetId}_instructor`],
				},
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_instructor`],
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
				setProfs(data.result.map((row: { [key: string]: string }) => row[`${datasetId}_instructor`]));
				setPassings(data.result.map((row: { [key: string]: number }) => row["overallPass"]));
			});
	}, [datasetId, department, setProfs, setPassings, course]);

	/// https://www.chartjs.org/docs/latest/
	const options = {
		indexAxis: "y" as const,
		barThickness: 30,
		aspectRatio: profs.length ? (10 / profs.length > 1.5 ? 1.5 : 10 / profs.length) : 1.5,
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
		labels: profs.map((prof) => {
			if (prof === "") {
				return "Secretive professor";
			} else {
				return titleCase(prof);
			}
		}),
		datasets: [
			{
				label: "Overall Passing Average Number",
				data: passings,
				backgroundColor: "rgba(255, 99, 132, 0.2)",
				borderColor: "rgb(255, 99, 132)",
				xAxisID: "Average Passing Number",
				yAxisID: "Professor Name",
			},
		],
	};

	return <Bar options={options} data={data} key={Date.now()} onResize={forceUpdate} />;
}

const Memoized = memo(TopProfByPassing);
export default Memoized;
