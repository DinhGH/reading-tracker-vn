import { test, expect } from "@playwright/test";

test.describe("Sandbox System E2E (Real Backend + Real Stripe + Real Gemini)", () => {
  test("completes real Stripe payment flow end-to-end without mocks", async ({
    page,
  }) => {
    await page.goto("/sandbox");

    await expect(
      page.getByRole("heading", { name: "Isolated Test Sandbox" }),
    ).toBeVisible();
    await expect(page.getByTestId("stripe-mode-badge")).toHaveText(
      "Stripe TEST",
      { timeout: 15000 },
    );

    // 1. Select Starter plan ($5) & fill customer/order fields
    await page.getByTestId("plan-starter").click();
    await page.getByTestId("payment-email-input").fill("e2e-buyer@example.com");
    await page.getByTestId("payment-order-ref-input").fill("e2e-order-101");

    // 2. Run instant Stripe test card (Visa Success) -> real PaymentIntent
    await page.getByTestId("test-card-select").selectOption("visa_success");
    await page.getByTestId("instant-test-charge-btn").click();

    const successResult = page.getByTestId("instant-charge-result");
    await expect(successResult).toBeVisible({ timeout: 20000 });
    await expect(successResult).toContainText('"success": true');
    await expect(successResult).toContainText('"status": "succeeded"');
    await expect(successResult).toContainText('"paymentIntentId": "pi_');
    await expect(successResult).toContainText('"amount": 5');

    // 3. Run instant Stripe test card (Declined) -> real Stripe decline handling
    await page.getByTestId("test-card-select").selectOption("declined");
    await page.getByTestId("instant-test-charge-btn").click();

    await expect(successResult).toContainText('"success": false', {
      timeout: 20000,
    });
    await expect(successResult).toContainText('"declineCode": "generic_decline"');

    // 4. Create real Stripe Hosted Checkout Session (inspect URL without leaving page)
    await page.getByTestId("auto-redirect-checkbox").uncheck();
    await page.getByTestId("stripe-checkout-btn").click();

    const checkoutResult = page.getByTestId("checkout-session-result");
    await expect(checkoutResult).toBeVisible({ timeout: 20000 });
    await expect(checkoutResult).toContainText("ID: cs_test_");

    const idText = await checkoutResult.locator(".font-mono").innerText();
    const sessionId = idText.replace("ID:", "").trim();
    expect(sessionId).toMatch(/^cs_test_/);

    const stripeLink = checkoutResult.getByRole("link", {
      name: "Open Stripe Checkout Page",
    });
    await expect(stripeLink).toHaveAttribute(
      "href",
      /https:\/\/checkout\.stripe\.com/,
    );

    // 5. Simulate returning from Stripe Checkout with ?payment_status=success&session_id=...
    await page.goto(
      `/sandbox?payment_status=success&session_id=${encodeURIComponent(sessionId)}`,
    );
    const returnBanner = page.getByTestId("checkout-return-banner");
    await expect(returnBanner).toBeVisible({ timeout: 20000 });
    await expect(returnBanner).toContainText("Checkout verified");
    await expect(returnBanner).toContainText(`sessionId: ${sessionId}`);

    // 6. Refresh recent transactions and confirm real Stripe records are listed
    await page.getByTestId("refresh-payments-btn").click();
    await expect(page.getByTestId("payment-panel")).toContainText("pi_", {
      timeout: 15000,
    });
  });

  test("answers internal project questions via real Gemini AI & knowledge files end-to-end", async ({
    page,
  }) => {
    await page.goto("/sandbox");

    await expect(page.getByTestId("knowledge-status-badge")).toHaveText(
      "Docs Loaded",
      { timeout: 15000 },
    );
    await expect(page.getByTestId("gemini-status-badge")).toHaveText(
      "Gemini Ready",
    );

    // 1. Select Chrome Extension & Tracking mode
    await page.getByTestId("ai-mode-extension_tracking").click();

    // 2. Ask first internal project question
    const chatInput = page.getByTestId("chat-input");
    await chatInput.fill(
      "Chrome Extension theo doi nhung trang bao nao trong du an?",
    );
    await page.getByTestId("chat-send-btn").click();

    // Expect user bubble and real Gemini response grounded in project-knowledge.md
    await expect(page.getByTestId("chat-message-user").first()).toContainText(
      "Chrome Extension theo doi nhung trang bao nao",
    );

    const firstAiReply = page.getByTestId("chat-message-ai").nth(1);
    await expect(firstAiReply).toBeVisible({ timeout: 30000 });
    await expect(firstAiReply).toContainText("vnexpress.net");
    await expect(firstAiReply).toContainText("dantri.com.vn");
    await expect(firstAiReply).toContainText("tuoitre.vn");
    await expect(firstAiReply).toContainText("extension_tracking");

    // 3. Ask follow-up question in same multi-turn chat
    await chatInput.fill("Timeout khong hoat dong duoc cau hinh bao nhieu giay?");
    await page.getByTestId("chat-send-btn").click();

    const secondAiReply = page.getByTestId("chat-message-ai").nth(2);
    await expect(secondAiReply).toBeVisible({ timeout: 30000 });
    await expect(secondAiReply).toContainText(/30|30000/);

    // 4. Clear chat history
    await page.getByTestId("clear-chat-btn").click();
    await expect(page.getByTestId("chat-message-user")).toHaveCount(0);
    await expect(page.getByTestId("chat-message-ai")).toHaveCount(1);
  });
});
