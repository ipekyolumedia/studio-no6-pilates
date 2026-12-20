import { createServerFn } from "@tanstack/react-start";
import { publicData } from "./core.server";

export const getSiteData = createServerFn({ method: "GET" }).handler(async () => {
  return publicData();
});
