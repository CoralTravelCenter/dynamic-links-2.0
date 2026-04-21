import {fileURLToPath, URL} from "node:url";
import {defineConfig} from "vite";
import monkey from "vite-plugin-monkey";

const widgetEntry = fileURLToPath(new URL("./src/widget/entry.ts", import.meta.url));
const monkeyEntry = fileURLToPath(new URL("./src/monkey/dev.ts", import.meta.url));

export default defineConfig(({mode, command}) => {
    const isMonkeyMode = mode === "monkey";
    const isProductionBuild = command === "build" && !isMonkeyMode;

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
            minify: "esbuild",
            lib: {
                entry: widgetEntry,
                name: "DynamicLinksWidget",
                formats: ["iife"],
                fileName: () => "dynamic-links.iife.js",
            },
        },
        esbuild: isProductionBuild ? {
            drop: ["console", "debugger"],
            legalComments: "none",
        } : undefined,
    };
});
