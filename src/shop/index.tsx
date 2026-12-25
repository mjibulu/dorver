import { useEffect } from "react";
import { Minus, Plus, ShoppingBasket, Trash2, UserRound } from "lucide-react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams } from "react-router";
import { asset, itemsTotal, productBySlug, products } from "../data/shop";
import { YOU } from "../store/simulate";
import { dispatch, useDemo } from "../store/store";
import { IconButton, useToast } from "../ui";
import { date, money } from "../ui/format";
import { Widget } from "../widget";
import "./shop.css";

function Home() {
  return (
    <>
      <section className="shop-hero">
        <div><h1>Candles, glass and dried stems</h1><Link className="shop-btn" to="/shop/products/shelf-set">View the shelf set</Link></div>
        <img src={asset("set.webp")} alt="" width="560" height="560" />
      </section>
      <ul className="products">
        {products.map((product) => (
          <li key={product.slug}>
            <Link to={`/shop/products/${product.slug}`}><img src={asset(product.image)} alt="" width="560" height="560" /><b>{product.name}</b><span>{money(product.price)}</span></Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function ProductPage() {
  const product = productBySlug(useParams().slug);
  const { basket } = useDemo();
  const toast = useToast();
  if (!product) return <Navigate to="/shop" replace />;
  const quantity = basket.find((item) => item.product === product.slug)?.quantity ?? 0;
  return (
    <article className="product">
      <img src={asset(product.image)} alt={product.name} width="560" height="560" />
      <div>
        <h1>{product.name}</h1>
        <p className="price">{money(product.price)}</p>
        <p>{product.text}</p>
        <button type="button" className="shop-btn" onClick={() => { dispatch({ type: "basket", product: product.slug, quantity: Math.min(quantity + 1, 99) }); toast("Added to basket"); }}>Add to basket</button>
      </div>
    </article>
  );
}

function Basket() {
  const { basket, orders } = useDemo();
  const navigate = useNavigate();
  const toast = useToast();
  if (!basket.length) return <><h1>Basket</h1><p className="muted">Your basket is empty.</p><Link className="shop-btn" to="/shop">View products</Link></>;
  const lines = [...basket].sort((one, two) => one.product.localeCompare(two.product));
  return (
    <>
      <h1>Basket</h1>
      <ul className="lines">
        {lines.map(({ product: slug, quantity }) => {
          const product = productBySlug(slug)!;
          const change = (next: number) => dispatch({ type: "basket", product: slug, quantity: next });
          return (
            <li key={slug}>
              <img src={asset(product.image)} alt="" width="64" height="64" />
              <div><b>{product.name}</b><span className="muted">{money(product.price)}</span></div>
              <div className="quantity">
                <IconButton label={quantity === 1 ? `Remove ${product.name}` : `One less ${product.name}`} onClick={() => change(quantity - 1)}>{quantity === 1 ? <Trash2 size={16} /> : <Minus size={16} />}</IconButton>
                <span>{quantity}</span>
                <IconButton label={`One more ${product.name}`} side="end" disabled={quantity >= 99} onClick={() => change(quantity + 1)}><Plus size={16} /></IconButton>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="total"><span>Total</span><b>{money(itemsTotal(basket))}</b></p>
      <button
        type="button" className="shop-btn"
        onClick={() => {
          dispatch({ type: "order", number: String(4821 + orders.length), at: Date.now() });
          toast("Sample order placed");
          void navigate("/shop/orders");
        }}
      >Place sample order</button>
    </>
  );
}

function Orders() {
  const { orders } = useDemo();
  const steps = ["Processing", "Shipped", "Delivered"];
  return (
    <>
      <h1>Orders</h1>
      {orders.map((order) => (
        <section className="order" key={order.number} aria-label={`Order #${order.number}`}>
          <div className="row-between"><b>Order #{order.number}</b><span>{money(order.total)}</span></div>
          <p className="muted">{date(order.at)} · {order.items.map((item) => `${item.quantity} × ${productBySlug(item.product)?.name}`).join(", ")}</p>
          <ol>{steps.map((step) => <li key={step} aria-current={order.status === step ? "step" : undefined}>{step}</li>)}</ol>
        </section>
      ))}
    </>
  );
}

function Account() {
  const you = useDemo().visitors.find((visitor) => visitor.id === YOU);
  return (
    <>
      <h1>Account</h1>
      <dl className="account">
        <dt>Name</dt><dd>{you?.name}</dd>
        <dt>Email</dt><dd>{you?.email}</dd>
        <dt>Billing details</dt><dd>{you?.name}<br />24 Harbour Lane<br />Bristol BS1 5TT</dd>
      </dl>
    </>
  );
}

export default function Shop() {
  const { basket } = useDemo();
  const { pathname } = useLocation();
  const path = pathname.replace(/^\/shop/, "").replace(/\/$/, "") || "/";
  // The workspace follows the visitor through the shop.
  useEffect(() => { dispatch({ type: "visit", visitorId: YOU, path, at: Date.now() }); }, [path]);
  const count = basket.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <div className="shop">
      <header>
        <Link className="shop-name" to="/shop">North &amp; Pine</Link>
        <nav aria-label="Shop">
          <NavLink to="/shop" end>Products</NavLink>
          <NavLink to="/shop/orders">Orders</NavLink>
          <NavLink className="icon-btn" to="/shop/account" aria-label="Account" data-tip="Account"><UserRound size={20} /></NavLink>
          <NavLink className="icon-btn" to="/shop/basket" aria-label={count ? `Basket, ${count}` : "Basket"} data-tip="Basket" data-side="end"><ShoppingBasket size={20} />{count > 0 && <span className="basket-count">{count}</span>}</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route index element={<Home />} />
          <Route path="products/:slug" element={<ProductPage />} />
          <Route path="basket" element={<Basket />} />
          <Route path="orders" element={<Orders />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/shop" replace />} />
        </Routes>
      </main>
      <Widget />
    </div>
  );
}
