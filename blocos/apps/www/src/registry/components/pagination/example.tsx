import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@blocos/blocks-ui/components/pagination";

export default function Example() {
  return (
    <Pagination aria-label="Paginação">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#" />
        </PaginationItem>
        {[1, 2, 3].map((pagina) => (
          <PaginationItem key={pagina}>
            <PaginationLink href="#" isActive={pagina === 2}>
              {pagina}
            </PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext href="#" />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
