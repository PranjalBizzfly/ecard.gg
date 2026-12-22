/**
 * Frontend-only form sending: the Contact and Book A Demo forms are not connected to a backend yet.
 * A valid submit shows the "Sending…" state for MOCK_SEND_MS, then the confirmation. Nothing leaves the browser.
 */
export const MOCK_SEND_MS = 600;
export const mockSend = () => new Promise<void>((resolve) => setTimeout(resolve, MOCK_SEND_MS));
