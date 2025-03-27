import { Heading, Input, Button, Stack } from "@chakra-ui/react";
import { FormControl, FormLabel, FormErrorMessage } from "@chakra-ui/form-control";
import React, { useState } from "react";
import Select from "react-select";

function AddDatasetForm(props: {
	id: string;
	setId: (id: string) => void;
	kind: string;
	setKind: (kind: string) => void;
	setFile: (file: File | undefined) => void;
	handleAdd: (e: React.FormEvent<HTMLFormElement>) => Promise<void> | void;
}) {
	const [idError, setIdError] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const validateId = (value: string) => /^[^_]+$/.test(value);

	const handleIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value;
		props.setId(value);
		setIdError(!validateId(value));
	};

	const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (idError) return;
		setIsSubmitting(true);
		try {
			await props.handleAdd(e);
		} finally {
			setIsSubmitting(false);
		}
	};

	const options = [
		{ value: "sections", label: "Sections" },
		{ value: "rooms", label: "Rooms", isDisabled: true },
	];

	return (
		<form onSubmit={onSubmit}>
			<Stack>
				<Heading size="lg">Add Dataset</Heading>

				<FormControl isInvalid={idError} isRequired>
					<FormLabel>ID</FormLabel>
					<Input
						type="text"
						value={props.id}
						onChange={handleIdChange}
						placeholder='ID must not contain "_" and has to be unique'
						onFocus={(e) => (e.target.placeholder = "")}
						onBlur={(e) => (e.target.placeholder = 'ID must not contain "_" and has to be unique')}
					/>
					{idError && <FormErrorMessage>ID cannot contain underscores.</FormErrorMessage>}
				</FormControl>

				<FormControl isRequired>
					<FormLabel>Kind</FormLabel>
					<Select
						options={options}
						value={options.find((option) => option.value === props.kind)}
						onChange={(selectedOption) => props.setKind(selectedOption?.value || "")}
					/>
				</FormControl>

				<FormControl isRequired>
					<FormLabel>File (.zip)</FormLabel>
					<Input type="file" accept=".zip" onChange={(e) => props.setFile(e.target.files?.[0])} />
				</FormControl>

				<Button type="submit" colorScheme="blue" loading={isSubmitting}>
					Submit
				</Button>
			</Stack>
		</form>
	);
}

export default AddDatasetForm;
