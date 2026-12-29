// "há 2 horas" no lugar de "2 hours ago"
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const timeAgoMessages = {
	justNow: "agora mesmo",
	past: (text: string) => (/\d/.test(text) ? `há ${text}` : text),
	future: (text: string) => (/\d/.test(text) ? `em ${text}` : text),
	year: (n: number, past: boolean) => (n === 1 ? (past ? "no ano passado" : "no ano que vem") : `${n} anos`),
	month: (n: number, past: boolean) => (n === 1 ? (past ? "no mês passado" : "no mês que vem") : `${n} meses`),
	week: (n: number, past: boolean) => (n === 1 ? (past ? "na semana passada" : "na semana que vem") : `${n} semanas`),
	day: (n: number, past: boolean) => (n === 1 ? (past ? "ontem" : "amanhã") : `${n} dias`),
	hour: (n: number) => count(n, "hora", "horas"),
	minute: (n: number) => count(n, "minuto", "minutos"),
	second: (n: number) => count(n, "segundo", "segundos"),
	invalid: "",
};
