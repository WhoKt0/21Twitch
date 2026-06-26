/** CSS-only arcade table scene — theme-ready background layer. */
export function TableBackground() {
  return (
    <div className="table-background" aria-hidden>
      <div className="table-background__vignette" />
      <div className="table-background__spotlight" />
      <div className="table-background__grid" />
      <div className="table-background__felt" />
    </div>
  );
}
