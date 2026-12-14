"use strict";

importScripts("page.js");

const TITLE = "Copy YouTube RSS feed";

const badgeTokens = new Map();

function isYouTubeUrl(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be";
  } catch (err) {
    return false;
  }
}

async function flash(tabId, text, color, title) {
  const token = (badgeTokens.get(tabId) || 0) + 1;
  badgeTokens.set(tabId, token);
  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color });
    await chrome.action.setBadgeTextColor({ tabId, color: "#ffffff" });
    await chrome.action.setBadgeText({ tabId, text });
    await chrome.action.setTitle({ tabId, title });
  } catch (err) {
    return;
  }
  setTimeout(() => {
    if (badgeTokens.get(tabId) !== token) return;
    chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {});
    chrome.action.setTitle({ tabId, title: TITLE }).catch(() => {});
  }, 2500);
}

// Chrome on Wayland reports a successful clipboard write that the rest of the
// desktop cannot paste, and a toolbar click leaves the page unfocused so the
// page clipboard rejects. The host runs wl-copy, which is the write that sticks.
function copyWithHost(text) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendNativeMessage("com.carl.youtube_rss", { text }, (response) => {
        const failed = chrome.runtime.lastError;
        resolve(!failed && Boolean(response && response.copied));
      });
    } catch (err) {
      resolve(false);
    }
  });
}

// Other desktops can still copy from the focused page. This stays synchronous
// and never returns the page clipboard promise: that promise does not settle
// when the document is unfocused, and the toolbar click then never finishes.
function writeClipboardInPage(text) {
  let ok = false;
  function onCopy(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    try {
      event.clipboardData.setData("text/plain", text);
      ok = true;
    } catch (err) {
      ok = false;
    }
  }
  document.addEventListener("copy", onCopy, true);
  try {
    document.execCommand("copy");
  } catch (err) {
    ok = false;
  }
  document.removeEventListener("copy", onCopy, true);
  return ok;
}

async function onClick(tab) {
  if (tab.id == null) return;
  if (!tab.url || !isYouTubeUrl(tab.url)) {
    await flash(tab.id, "!", "#9a3412", "Open a YouTube channel or playlist");
    return;
  }
  try {
    const [injected] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: copyYouTubeFeed,
    });
    const result = injected && injected.result;
    if (!result || !result.url) {
      await flash(tab.id, "!", "#9a3412", "No YouTube RSS feed on this page");
      return;
    }
    let copied = await copyWithHost(result.url);
    if (!copied) {
      const [fallback] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: "MAIN",
        func: writeClipboardInPage,
        args: [result.url],
      });
      copied = Boolean(fallback && fallback.result);
    }
    if (!copied) {
      await flash(tab.id, "!", "#9a3412", "Could not copy " + result.url);
      return;
    }
    await flash(tab.id, "OK", "#166534", "Copied " + result.url);
  } catch (err) {
    await flash(tab.id, "!", "#9a3412", "Could not copy the YouTube RSS feed");
  }
}

chrome.action.onClicked.addListener((tab) => {
  void onClick(tab);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  badgeTokens.delete(tabId);
});
