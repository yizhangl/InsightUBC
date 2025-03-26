import axios from 'axios';

const API_URL = "http://localhost:4321";

export const addDataset = async (id: string, file: File) => {
	const url = `${API_URL}/dataset/${id}/sections`;

	const arrayBuffer = await file.arrayBuffer();

	const response = await axios.put(url, arrayBuffer, {
		headers: { 'Content-Type': 'application/octet-stream' },
	});

	return response.data;
};

export const removeDataset = async (id: string) => {
	const response = await axios.delete(`${API_URL}/dataset/${id}`);
	return response.data;
};

export const getDatasets = async () => {
	const response = await axios.get(`${API_URL}/datasets`);
	return response.data.result; // returns array of datasets
};
