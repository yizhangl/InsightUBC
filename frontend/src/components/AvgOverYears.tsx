import { Line } from "react-chartjs-2";
import { useEffect, useState, memo, useReducer } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

function AvgOverYears({ datasetId, department, course }: { datasetId: string; department: string; course: string }) {
	const SERVER_HOST = "http://localhost:4321";
	const [years, setYears] = useState<Array<string>>([]);
	const [averages, setAverages] = useState<Array<number>>([]);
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
				COLUMNS: [`${datasetId}_year`, "overallAvg"],
				ORDER: {
					dir: "DOWN",
					keys: [`${datasetId}_year`],
				},
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_year`],
				APPLY: [
					{
						overallAvg: {
							AVG: `${datasetId}_avg`,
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
				setYears(data.result.map((row: { [key: string]: string }) => row[`${datasetId}_year`]));
				setYears((allYears) => allYears.slice(0, 10).reverse());
				setAverages(data.result.map((row: { [key: string]: number }) => row["overallAvg"]));
			});
	}, [datasetId, department, setYears, setAverages, course]);

	/// https://www.chartjs.org/docs/latest/
	const options = {
		indexAxis: "x" as const,
		barThickness: 30,
		aspectRatio: 1,
		scales: {
			x: {
				ticks: {
					color: "white",
					font: {
						size: 20,
					},
				},
			},
			y: {
				suggestedMin: 60,
				suggestedMax: 90,
				ticks: {
					color: "white",
				},
			},
		},
	};

	const data = {
		labels: years.map((year) => {
			if (year === "1900") {
				return "Overall";
			} else {
				return year;
			}
		}),
		datasets: [
			{
				label: "Overall Average",
				data: averages,
				backgroundColor: "rgba(255, 99, 132, 0.2)",
				borderColor: "rgb(255, 99, 132)",
				xAxisID: "Year",
				yAxisID: "Overall Average",
			},
		],
	};

	return <Line options={options} data={data} key={Date.now()} onResize={forceUpdate} />;
}

const Memoized = memo(AvgOverYears);
export default Memoized;
