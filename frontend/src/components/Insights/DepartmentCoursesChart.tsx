
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface ChartData {
	name: string;
	count: number;
}

const data: ChartData[] = [
	{ name: "CPSC", count: 120 },
	{ name: "MATH", count: 95 },
	// Later, dynamically fetch this data from your backend
];

const DepartmentCoursesChart: React.FC = () => (
	<BarChart width={600} height={300} data={data}>
		<XAxis dataKey="name" />
		<YAxis />
		<Tooltip />
		<Legend />
		<Bar dataKey="count" fill="#1890ff" />
	</BarChart>
);

export default DepartmentCoursesChart;
