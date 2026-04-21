import markup from "./markup.html?raw";
import {bootstrapDynamicLinksWidget} from "./widget/entry";

document.body.insertAdjacentHTML("afterbegin", markup);
bootstrapDynamicLinksWidget();
