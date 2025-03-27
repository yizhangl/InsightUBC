import { Button, Table } from "@chakra-ui/react";
import { InsightDataset } from "../../../src/controller/IInsightFacade";

// https://chakra-ui.com/docs/components/table
// TODO
function ListDatasetTable(props: {
	datasets: InsightDataset[];
	setSelectedDataset: (id: string) => void;
	handleRemove: (id: string) => void;
}) {
	return (
		<Table.Root>
			<thead>
				<tr>
					<th></th>
					<th>ID</th>
					<th>Kind</th>
					<th>Rows</th>
					<th>Actions</th>
				</tr>
			</thead>
			<tbody>
				{props.datasets.map((dataset) => (
					<tr key={dataset.id}>
						<td>
							<input
								type="radio"
								style={{
									width: "20px",
									height: "20px",
									cursor: "pointer",
								}}
								name="datasetSelection"
								onChange={() => props.setSelectedDataset(dataset.id)}
							/>
						</td>
						<td
							width="100%"
							// maxWidth={{
							// 	base: "100%",
							// 	lg: "100px",
							// }}
						>
							{dataset.id}
						</td>
						<td>{dataset.kind}</td>
						<td>{dataset.numRows}</td>
						<td>
							<Button onClick={() => props.handleRemove(dataset.id)}>Remove</Button>
						</td>
					</tr>
				))}
			</tbody>
		</Table.Root>
	);
}

export default ListDatasetTable;
