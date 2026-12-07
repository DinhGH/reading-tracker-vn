import { test, expect } from "@playwright/test";

test.describe("Reading Analytics Dashboard System E2E (Real Server)", () => {
  test("loads real dashboard shell and connects to backend server without mocks", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Reading Analytics Dashboard" }),
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Overall Statistics")).toBeVisible();
    await expect(page.getByText("Weekly Activity Trends")).toBeVisible();
    await expect(page.getByText("Articles Read")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sessions" })).toBeVisible();

    // If database has session rows, verify Expand -> Collapse works properly
    const expandButton = page.getByRole("button", { name: "Expand" }).first();
    if ((await expandButton.count()) > 0) {
      await expandButton.click();
      await expect(
        page.getByRole("button", { name: "Collapse" }).first(),
      ).toBeVisible();
    }
  });
});
