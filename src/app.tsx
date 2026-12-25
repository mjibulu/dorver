import { lazy, Suspense, useEffect, useState } from "react";
import { Columns2, Github, Headphones, Moon, RotateCcw, ShoppingBag, Sun } from "lucide-react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
import { asset } from "./data/shop";
import { reset } from "./store/store";
import { IconButton, useToast } from "./ui";

const Landing = lazy(() => import("./landing"));
const Shop = lazy(() => import("./shop"));
const Workspace = lazy(() => import("./workspace"));

/** The side-by-side view shows the shop and the workspace in frames, without a second bar. */
const framed = window.self !== window.top;

const tabs = [
  { to: "/shop", label: "Shop", icon: ShoppingBag },
  { to: "/workspace", label: "Workspace", icon: Headphones },
  { to: "/side-by-side", label: "Side by side", icon: Columns2 },
];

function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? "light");
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    const follow = (event: StorageEvent) => { if (event.key === "dorver-theme" && event.newValue) setTheme(event.newValue); };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, []);
  return [theme, (next: string) => {
    setTheme(next);
    try { localStorage.setItem("dorver-theme", next); } catch { /* The choice lasts for this visit. */ }
  }] as const;
}

function DemoBar({ theme, setTheme }: { theme: string; setTheme: (theme: string) => void }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <header className="demo-bar">
      <Link className="brand" to="/" aria-label="Dorver">
        <img className="light-only" src={asset("dorver-logo.svg")} alt="" width="24" height="26" /><img className="dark-only" src={asset("dorver-logo-dark-background.svg")} alt="" width="24" height="26" /><span>Dorver</span>
      </Link>
      <nav aria-label="Demo">
        {tabs.map(({ to, label, icon: Icon }) => <NavLink key={to} className="tab" to={to}><Icon size={16} aria-hidden="true" />{label}</NavLink>)}
      </nav>
      <div className="demo-tools">
        <IconButton
          label="Reset demo" side="end"
          onClick={() => {
            reset();
            if (pathname.startsWith("/workspace/inbox/")) void navigate("/workspace/inbox");
            toast("Demo reset");
          }}
        ><RotateCcw size={18} /></IconButton>
        <IconButton label={other === "dark" ? "Dark theme" : "Light theme"} side="end" onClick={() => setTheme(other)}>
          {other === "dark" ? <Moon size={18} /> : <Sun size={18} />}
        </IconButton>
        <a className="icon-btn" href="https://github.com/mjibulu/dorver" aria-label="GitHub" data-tip="GitHub" data-side="end"><Github size={18} /></a>
      </div>
    </header>
  );
}

function SideBySide() {
  const [show, setShow] = useState("shop");
  return (
    <main className="both" data-show={show}>
      <h1 className="sr">Shop and workspace</h1>
      <div className="both-tabs" role="tablist" aria-label="View">
        {["shop", "workspace"].map((name) => (
          <button
            key={name} type="button" role="tab" aria-selected={show === name} tabIndex={show === name ? 0 : -1} onClick={() => setShow(name)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              setShow(name === "shop" ? "workspace" : "shop");
              ((event.currentTarget.nextElementSibling ?? event.currentTarget.previousElementSibling) as HTMLElement).focus();
            }}
          >
            {name === "shop" ? "Shop" : "Workspace"}
          </button>
        ))}
      </div>
      <iframe src={asset("shop")} title="Shop" />
      <iframe src={asset("workspace/inbox")} title="Workspace" />
    </main>
  );
}

function NotFound() {
  return <main className="missing"><h1>Page not found</h1><Link className="btn primary" to="/">Go to the start</Link></main>;
}

function Title() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = pathname.split("/").filter(Boolean).slice(0, 2).at(-1)?.replaceAll("-", " ");
    document.title = page ? `${page[0]!.toUpperCase()}${page.slice(1)} · Dorver demo` : "Dorver demo";
  }, [pathname]);
  return null;
}

export function App() {
  const [theme, setTheme] = useTheme();
  const { pathname } = useLocation();
  return (
    <div className="demo-app">
      <Title />
      {!framed && pathname !== "/" && <DemoBar theme={theme} setTheme={setTheme} />}
      <div className="demo-body">
        <Suspense>
          <Routes>
            <Route path="/" element={<Landing theme={theme} setTheme={setTheme} />} />
            <Route path="/shop/*" element={<Shop />} />
            <Route path="/workspace/*" element={<Workspace />} />
            <Route path="/side-by-side" element={<SideBySide />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}
