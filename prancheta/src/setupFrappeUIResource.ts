// Placed in separate file to setup frappe resource fetcher before loading the app.
import { ready } from "@/local";
import { installLocalServer } from "@/local/server";
import { frappeRequest, setConfig } from "frappe-ui";

// só na aplicação de verdade: os testes importam o banco sem existir uma janela
installLocalServer(ready);

setConfig("resourceFetcher", frappeRequest);
