/** Sem servidor não há ninguém para avisar: os métodos ficam, sem fazer nada. */
export default class RealTimeHandler {
	on(_event: string, _callback: (...args: any[]) => void) {}
	off(_event: string, _callback: (...args: any[]) => void) {}
	emit(_event: string, ..._args: any[]) {}
	doctype_subscribe(_doctype: string) {}
	doctype_unsubscribe(_doctype: string) {}
	doc_subscribe(_doctype: string, _docname: string) {}
	doc_unsubscribe(_doctype: string, _docname: string) {}
	doc_open(_doctype: string, _docname: string) {}
	doc_close(_doctype: string, _docname: string) {}
	publish(_event: string, _message: any) {}
}
