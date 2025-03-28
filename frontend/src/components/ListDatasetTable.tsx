import { Button, Stack, Table } from "@chakra-ui/react";
import { InsightDataset } from "../../../src/controller/IInsightFacade";
import { useState } from "react";

// https://chakra-ui.com/docs/components/table
function ListDatasetTable(props: {
	datasets: InsightDataset[];
	setSelectedDataset: (id: string) => void;
	handleRemove: (id: string) => void;
}) {
	const [page] = useState(1);
	const pageSize = 5;
	const paginatedDatasets = props.datasets.slice((page - 1) * pageSize, page * pageSize);

	return (
		<Stack width="full" gap="5">
			<Table.Root size="sm" variant="outline" striped>
				<Table.Header>
					<Table.Row>
						<Table.ColumnHeader></Table.ColumnHeader>
						<Table.ColumnHeader>ID</Table.ColumnHeader>
						<Table.ColumnHeader>Kind</Table.ColumnHeader>
						<Table.ColumnHeader>Rows</Table.ColumnHeader>
						<Table.ColumnHeader>Actions</Table.ColumnHeader>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{paginatedDatasets.map((dataset) => (
						<Table.Row key={dataset.id}>
							<Table.Cell>
								<input
									type="radio"
									style={{
										width: "20px",
										height: "20px",
										cursor: "pointer",
									}}
									name="datasetSelection"
									aria-label={`Select dataset ${dataset.id}`}
									onChange={() => props.setSelectedDataset(dataset.id)}
								/>
							</Table.Cell>
							<Table.Cell width="100%">{dataset.id}</Table.Cell>
							<Table.Cell>{dataset.kind}</Table.Cell>
							<Table.Cell>{dataset.numRows}</Table.Cell>
							<Table.Cell>
								<Button onClick={() => props.handleRemove(dataset.id)}>Remove</Button>
							</Table.Cell>
						</Table.Row>
					))}
				</Table.Body>
			</Table.Root>
		</Stack>
	);
}

export default ListDatasetTable;
