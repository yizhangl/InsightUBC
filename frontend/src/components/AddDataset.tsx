import React, { useState } from 'react';
import { addDataset } from '../api/datasetApi';
import { Button, Input, Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';

const AddDataset: React.FC<{ refreshDatasets: () => void }> = ({ refreshDatasets }) => {
	const [datasetId, setDatasetId] = useState('');
	const [file, setFile] = useState<File | null>(null);

	const handleAdd = async () => {
		if (!datasetId || !file) {
			message.error('Dataset ID and file are required.');
			return;
		}

		try {
			await addDataset(datasetId, file);
			message.success(`Dataset "${datasetId}" added successfully!`);
			refreshDatasets(); // refresh dataset list after adding
			setDatasetId('');
			setFile(null);
		} catch (error) {
			message.error(`Failed to add dataset: ${error}`);
		}
	};

	return (
		<div style={{ marginBottom: 20 }}>
			<Input
				placeholder="Enter dataset ID"
				value={datasetId}
				onChange={(e) => setDatasetId(e.target.value)}
				style={{ width: 200, marginRight: 10 }}
			/>
			<Upload
				beforeUpload={(file) => {
					setFile(file);
					return false; // prevent automatic upload
				}}
				maxCount={1}
			>
				<Button icon={<UploadOutlined />}>Select Zip File</Button>
			</Upload>
			<Button type="primary" onClick={handleAdd} style={{ marginLeft: 10 }}>
				Add Dataset
			</Button>
		</div>
	);
};

export default AddDataset;
