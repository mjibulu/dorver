const files = import.meta.glob<string>("/node_modules/flag-icons/flags/4x3/{gb,se,de,fr,us,jp,es,au,ng,it,ca,br,nl,no,gh,pt,kr}.svg", { eager: true, query: "?url", import: "default" });

export function Flag({ country }: { country: string }) {
  return <img className="flag" src={files[`/node_modules/flag-icons/flags/4x3/${country.toLowerCase()}.svg`]} alt="" />;
}
