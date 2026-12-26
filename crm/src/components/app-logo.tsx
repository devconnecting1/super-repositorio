import type { SVGProps } from "react";

/*
 * O logotipo do SIGRA: três cubos cheios. Herda a cor do texto, então fica preto no tema claro e
 * branco no escuro. O nome "SIGRA" vai sempre ao lado, nunca dentro do desenho.
 */

function Cubes({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="69 69 362 362"
      width={500}
      height={500}
      fill="currentColor"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function AppLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <Cubes strokeWidth={7.5} {...props}>
      <path d="M333.68 217.94L250 266.25L166.32 217.94L166.32 121.31L250 73L333.68 121.31Z" />
      <path d="M259.13 378.69L259.13 282.06L342.81 233.75L426.49 282.06L426.49 378.69L342.81 427Z" />
      <path d="M157.19 233.75L240.87 282.06L240.87 378.69L157.19 427L73.51 378.69L73.51 282.06Z" />
    </Cubes>
  );
}

/** Só para 16 px: os mesmos cubos um pouco menores, para a fresta entre eles não sumir. */
export function AppLogoSmall(props: SVGProps<SVGSVGElement>) {
  return (
    <Cubes strokeWidth={4} {...props}>
      <path d="M326.15 213.59L250 257.55L173.85 213.59L173.85 125.66L250 81.70L326.15 125.66Z" />
      <path d="M266.66 374.34L266.66 286.41L342.81 242.45L418.96 286.41L418.96 374.34L342.81 418.30Z" />
      <path d="M157.19 242.45L233.34 286.41L233.34 374.34L157.19 418.30L81.04 374.34L81.04 286.41Z" />
    </Cubes>
  );
}
