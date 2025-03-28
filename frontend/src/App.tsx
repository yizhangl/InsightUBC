import { useEffect, useState } from "react";
import "./App.css";
import { InsightDataset } from "../../src/controller/IInsightFacade";
import { Heading, Container, Grid, GridItem, Text, Flex } from "@chakra-ui/react";
import Query from "./components/Query";
import AddDatasetForm from "./components/AddDatasetForm";
import ListDatasetTable from "./components/ListDatasetTable";

function App() {
	const SERVER_HOST = "http://localhost:4321";
	const [datasets, setDatasets] = useState(Array<InsightDataset>());
	const [id, setId] = useState("");
	const [kind, setKind] = useState("sections");
	const [file, setFile] = useState<File>();
	const [updateListener, setUpdateListener] = useState(false);
	const [selectedDataset, setSelectedDataset] = useState<string>();

	useEffect(() => {
		fetch(`${SERVER_HOST}/datasets`)
			.then(async (res) => {
				if (!res.ok) throw new Error((await res.json()).error);
				return res.json();
			})
			.then((data) => setDatasets(data.result))
			.catch((err) => alert(err));
	}, [setDatasets, updateListener]);

	const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();

		fetch(`${SERVER_HOST}/dataset/${id}/${kind}`, {
			method: "PUT",
			body: file,
		})
			.then(async (res) => {
				if (!res.ok) throw new Error((await res.json()).error);
				return res.json();
			})
			.then((data) => {
				if (data.error) alert(data.error);
				alert("Dataset added successfully!");
			})
			.then(() => {
				setUpdateListener(!updateListener);
			})
			.catch((error: any) => {
				alert("Failed to add dataset: " + error);
			});

		setId("");
	};

	const handleRemove = (id: string) => {
		fetch(`${SERVER_HOST}/dataset/${id}`, {
			method: "DELETE",
		})
			.then(async (res) => {
				if (!res.ok) throw new Error((await res.json()).error);
				return res.json();
			})
			.then((data) => {
				if (data.error) alert(data.error);
				else alert("Dataset removed successfully!");
			})
			.then(() => {
				setUpdateListener(!updateListener);
			});
	};

	return (
		<Container maxW="container.lg" padding="20px">
			<Grid
				templateRows="repeat(3, auto)"
				templateColumns={{ base: "repeat(1, 1fr)", lg: "repeat(2, 1fr)" }}
				gap="10px"
			>
				{/* Title Section */}
				<GridItem colSpan={{ base: 1, lg: 2 }} border="1px" padding="15px" borderRadius="15px"></GridItem>

				{/* List Dataset Section */}
				<GridItem border="1px" padding="15px" borderRadius="15px">
					<Heading size="lg">List Dataset</Heading>
					<ListDatasetTable datasets={datasets} setSelectedDataset={setSelectedDataset} handleRemove={handleRemove} />
				</GridItem>

				{/* Section Insights  */}
				<GridItem rowSpan={2} border="1px" padding="15px" borderRadius="15px">
					<Heading size="lg">Section Insights </Heading>
					{selectedDataset ? (
						<Query datasetId={selectedDataset} />
					) : (
						<Flex height="100%" minHeight="500px" justifyContent="center" alignItems="center">
							<Text>Select a dataset to get started</Text>
						</Flex>
					)}
				</GridItem>

				{/* Add Dataset Section */}
				<GridItem border="1px" padding="15px" borderRadius="15px">
					<AddDatasetForm id={id} setId={setId} kind={kind} setKind={setKind} setFile={setFile} handleAdd={handleAdd} />
				</GridItem>
			</Grid>
		</Container>
	);
}

export default App;
