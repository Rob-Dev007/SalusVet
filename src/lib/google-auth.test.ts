import { describe, expect, it } from "vitest";
import { googleCredentials } from "./google-auth";

describe("googleCredentials", () => {
  it("con las dos variables, Google queda activo", () => {
    expect(googleCredentials({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secreto" })).toEqual({
      clientId: "id",
      clientSecret: "secreto",
    });
  });

  it.each([
    {},
    { GOOGLE_CLIENT_ID: "id" },
    { GOOGLE_CLIENT_SECRET: "secreto" },
    { GOOGLE_CLIENT_ID: " ", GOOGLE_CLIENT_SECRET: "secreto" },
  ])("si falta alguna (%j), Google queda apagado", (env) => {
    expect(googleCredentials(env)).toBeNull();
  });
});
