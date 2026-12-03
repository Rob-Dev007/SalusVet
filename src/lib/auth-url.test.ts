import { describe, expect, it } from "vitest";
import { authBaseURL } from "./auth-url";

describe("authBaseURL", () => {
  it("en desarrollo solo permite localhost", () => {
    expect(authBaseURL({ BETTER_AUTH_URL: "http://localhost:3000" })).toEqual({
      allowedHosts: ["localhost:3000"],
      fallback: "http://localhost:3000",
    });
  });

  it("en una preview de Vercel permite la URL del despliegue y la de la rama", () => {
    const { allowedHosts, fallback } = authBaseURL({
      VERCEL_PROJECT_PRODUCTION_URL: "salusvet.vercel.app",
      VERCEL_URL: "salusvet-abc123-rob.vercel.app",
      VERCEL_BRANCH_URL: "salusvet-git-feat-x-rob.vercel.app",
    });
    expect(allowedHosts).toEqual([
      "salusvet.vercel.app",
      "salusvet-abc123-rob.vercel.app",
      "salusvet-git-feat-x-rob.vercel.app",
    ]);
    expect(fallback).toBe("https://salusvet.vercel.app");
  });

  it("nunca usa comodines: solo direcciones exactas de este proyecto", () => {
    const { allowedHosts } = authBaseURL({ VERCEL_URL: "salusvet-abc123-rob.vercel.app" });
    expect(allowedHosts.some((host) => host.includes("*"))).toBe(false);
  });

  it("BETTER_AUTH_URL (dominio propio) tiene prioridad como fallback", () => {
    const { allowedHosts, fallback } = authBaseURL({
      BETTER_AUTH_URL: "https://salusvet.app/",
      VERCEL_PROJECT_PRODUCTION_URL: "salusvet.vercel.app",
    });
    expect(allowedHosts).toEqual(["salusvet.app", "salusvet.vercel.app"]);
    expect(fallback).toBe("https://salusvet.app/");
  });

  it("quita duplicados e ignora valores vacíos o mal escritos", () => {
    const { allowedHosts } = authBaseURL({
      BETTER_AUTH_URL: "https://salusvet.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "salusvet.vercel.app",
      VERCEL_URL: "",
      VERCEL_BRANCH_URL: "http://[mal",
    });
    expect(allowedHosts).toEqual(["salusvet.vercel.app"]);
  });
});
