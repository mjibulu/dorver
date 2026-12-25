import { asset, pageTitle, productBySlug, products } from "../data/shop";
import type { Visitor } from "../types";
import { money } from "../ui/format";
import "./screen.css";

/** The shop as the visitor sees it, drawn from the page they are on. */
export function ShopScreen({ path, visitor }: { path: string; visitor: Visitor }) {
  const product = productBySlug(path.split("/").pop());
  return (
    <div className="screen" role="img" aria-label={`${visitor.name} is on ${pageTitle(path)}`}>
      <div className="screen-bar"><i /><i /><i /><span>northpine.example{path}</span></div>
      <div className="screen-page">
        <b>North &amp; Pine</b>
        {product ? (
          <div className="screen-product"><img src={asset(product.image)} alt="" /><div><p>{product.name}</p><span>{money(product.price)}</span></div></div>
        ) : path === "/" ? (
          <div className="screen-grid">{products.map((item) => <img key={item.slug} src={asset(item.image)} alt="" />)}</div>
        ) : <p>{pageTitle(path)}</p>}
      </div>
    </div>
  );
}
