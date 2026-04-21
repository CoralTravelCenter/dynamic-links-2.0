import markup from "../markup.html?raw";
import { bootstrapDynamicLinksWidget } from "../widget/entry";
import { hostReactAppReady } from "./host-react-app-ready";

const MONKEY_ROOT_ID = "dynamic-links-monkey-root";
const targetSelector = "#__next > div";

function ensureMonkeyRoot(hostElement: HTMLElement): HTMLElement {
	const existingRoot = document.getElementById(MONKEY_ROOT_ID);
	if (existingRoot) {
		return existingRoot;
	}

	const root = document.createElement("div");
	root.id = MONKEY_ROOT_ID;
	root.style.display = "flex";
	root.style.flexDirection = "column";
	root.style.position = "fixed";
	root.style.right = "16px";
	root.style.bottom = "16px";
	root.style.zIndex = "2147483647";
	root.style.padding = "12px 16px";
	root.style.background = "#ffffff";
	root.style.border = "1px solid #d9d9d9";
	root.style.borderRadius = "12px";
	root.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.12)";

	hostElement.append(root);
	return root;
}

function ensureDemoMarkup(root: HTMLElement): void {
	if (root.querySelector("[data-search-type]")) {
		return;
	}

	root.insertAdjacentHTML("afterbegin", markup);
}

export async function bootstrapMonkeyRuntime(): Promise<void> {
	const hostElement = await hostReactAppReady(targetSelector);
	const root = ensureMonkeyRoot(hostElement);
	ensureDemoMarkup(root);
	bootstrapDynamicLinksWidget();
}

void bootstrapMonkeyRuntime().catch((error: unknown) => {
	console.error("DynamicLinks: unable to mount monkey sandbox", error);
});
