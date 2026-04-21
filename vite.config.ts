import {fileURLToPath, URL} from "node:url";
import {defineConfig} from "vite";
import monkey from "vite-plugin-monkey";

const widgetEntry = fileURLToPath(new URL("./src/widget/entry.ts", import.meta.url));
const monkeyEntry = fileURLToPath(new URL("./src/monkey/dev.ts", import.meta.url));

export default defineConfig(({mode}) => {
    const isMonkeyMode = mode === "monkey";

    return {
        plugins: [
            isMonkeyMode && monkey({
                entry: monkeyEntry,
                userscript: {
                    icon: "https://vitejs.dev/logo.svg",
                    namespace: "dynamic-links",
                    match: ["https://www.coral.ru/*"],
                },
            }),
        ].filter(Boolean),
        build: isMonkeyMode ? undefined : {
            target: "esnext",
            sourcemap: false,
            lib: {
                entry: widgetEntry,
                name: "DynamicLinksWidget",
                formats: ["iife"],
                fileName: () => "dynamic-links.iife.js",
            },
        },
    };
});
