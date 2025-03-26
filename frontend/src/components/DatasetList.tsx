import React, { useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { getDatasets, removeDataset } from '../api/datasetApi';
import { Button, List, message } from 'antd';

interface Dataset {
	id: string;
	kind: string;
	numRows: number;
}

export interface DatasetListRef {
	fetchDatasets: () => void;
}

const DatasetList = forwardRef<DatasetListRef>((props, ref) => {
	const [datasets, setDatasets] = useState<Dataset[]>([]);

	const fetchDatasets = async () => {
		try {
			const data = await getDatasets();
			setDatasets(data);
		} catch (error) {
			message.error(`Error fetching datasets: ${error}`);
		}
	};

	useImperativeHandle(ref, () => ({ fetchDatasets }));

	useEffect(() => {
		fetchDatasets();
	}, []);

	const handleRemove = async (id: string) => {
		try {
			await removeDataset(id);
			message.success(`Dataset "${id}" removed.`);
			fetchDatasets();
		} catch (error) {
			message.error(`Failed to remove dataset: ${error}`);
		}
	};

	return (
		<List
			header={<strong>Current Datasets</strong>}
			bordered
			dataSource={datasets}
			renderItem={(dataset) => (
				<List.Item
					actions={[
						<Button danger onClick={() => handleRemove(dataset.id)}>
							Remove
						</Button>,
					]}
				>
					<List.Item.Meta
						title={`Dataset ID: ${dataset.id}`}
						description={`Type: ${dataset.kind}, Rows: ${dataset.numRows}`}
					/>
				</List.Item>
			)}
		/>
	);
});

export default DatasetList;
