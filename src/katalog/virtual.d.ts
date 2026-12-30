declare module "virtual:katalog" {
  const module: import("./schema.ts").Modul[];
  export default module;
}
