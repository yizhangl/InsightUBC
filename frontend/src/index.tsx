import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";
import {ChakraProvider, createSystem, defaultConfig, defineConfig} from "@chakra-ui/react";

const root = ReactDOM.createRoot(document.getElementById("root") as HTMLElement);
const config = defineConfig({
	theme: {
		keyframes: {
			shakeX: {
				"0%, 100%": { transform: "translateX(-100%)" },
				"50%": { transform: "translateX(100%)" },
			},
		},
		tokens: {
			animations: {
				shakeX: { value: "shakeX 1s ease-in-out infinite" },
			},
		},
	},
})

export const system = createSystem(defaultConfig, config)

// https://stackoverflow.com/questions/79148516/property-value-is-missing-in-type-children-element-but-required-in-typ
root.render(
	<React.StrictMode>
		<ChakraProvider value={system}>
			<App />
		</ChakraProvider>
	</React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
