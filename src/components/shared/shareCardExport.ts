const waitForImage = async (image: HTMLImageElement): Promise<void> => {
  if (image.complete && image.naturalWidth > 0) return;
  await new Promise<void>((resolve) => {
    image.addEventListener("load", () => resolve(), { once: true });
    image.addEventListener("error", () => resolve(), { once: true });
  });
};

const imageToDataUrl = async (source: string): Promise<string | null> => {
  try {
    const response = await fetch(source, { mode: "cors", credentials: "omit" });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Image conversion failed."));
      reader.onerror = () => reject(reader.error ?? new Error("Image conversion failed."));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const inlineComputedStyles = (source: Element, clone: Element): void => {
  const computed = window.getComputedStyle(source);
  const target = clone as HTMLElement;
  for (let index = 0; index < computed.length; index += 1) {
    const property = computed.item(index);
    const value = computed.getPropertyValue(property);
    // Avoid carrying external CSS image URLs into the export document.
    if (property === "background-image" && value.includes("url(")) {
      target.style.setProperty(property, "none");
    } else {
      target.style.setProperty(property, value, computed.getPropertyPriority(property));
    }
  }

  const sourceChildren = Array.from(source.children);
  const cloneChildren = Array.from(clone.children);
  sourceChildren.forEach((child, index) => {
    const cloneChild = cloneChildren[index];
    if (cloneChild) inlineComputedStyles(child, cloneChild);
  });
};

const inlineImages = async (clone: HTMLElement): Promise<void> => {
  const images = Array.from(clone.querySelectorAll("img"));
  await Promise.all(images.map(async (image) => {
    const source = image.getAttribute("src") || "";
    if (!source) {
      image.remove();
      return;
    }
    const absoluteUrl = new URL(source, document.baseURI).href;
    const dataUrl = await imageToDataUrl(absoluteUrl);
    if (dataUrl) {
      image.setAttribute("src", dataUrl);
      image.removeAttribute("srcset");
      image.removeAttribute("crossorigin");
    } else {
      // Never let a remote image taint the export canvas.
      const fallback = document.createElement("span");
      fallback.textContent = image.alt || "Sheng";
      fallback.setAttribute("style", "display:inline-flex;align-items:center;justify-content:center;color:#8ef27c;font-weight:700;font-size:12px;");
      image.replaceWith(fallback);
    }
  }));
};

const elementToPng = async (element: HTMLElement): Promise<Blob> => {
  await document.fonts.ready;
  await Promise.all(Array.from(element.querySelectorAll("img")).map(waitForImage));

  const clone = element.cloneNode(true) as HTMLElement;
  inlineComputedStyles(element, clone);
  await inlineImages(clone);

  clone.style.width = `${element.offsetWidth}px`;
  clone.style.height = `${element.offsetHeight}px`;
  clone.style.margin = "0";
  clone.style.transform = "none";
  clone.style.position = "static";
  clone.style.boxSizing = "border-box";

  const markup = new XMLSerializer().serializeToString(clone);
  const width = Math.max(1, element.offsetWidth);
  const height = Math.max(1, element.offsetHeight);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;overflow:hidden;">${markup}</div></foreignObject></svg>`;
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const image = new Image();
    image.decoding = "async";
    image.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not render the Sheng card."));
    });

    const scale = 3;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("PNG export is not supported by this browser.");

    context.scale(scale, scale);
    context.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not create the PNG image."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

const safeFilename = (word: string): string =>
  `sheng-${word.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "word"}.png`;

export const downloadShengCard = async (element: HTMLElement, word: string): Promise<void> => {
  const blob = await elementToPng(element);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = safeFilename(word);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const shareShengCard = async (element: HTMLElement, word: string, shareUrl: string): Promise<void> => {
  const blob = await elementToPng(element);
  const file = new File([blob], safeFilename(word), { type: "image/png" });

  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: `${word} — Sheng`,
      text: `Discover the meaning of ${word} on Sheng.`,
      url: shareUrl,
      files: [file],
    });
    return;
  }

  if (navigator.share) {
    await navigator.share({
      title: `${word} — Sheng`,
      text: `Discover the meaning of ${word} on Sheng: ${shareUrl}`,
      url: shareUrl,
    });
    return;
  }

  // Desktop browsers without Web Share: download the image and copy the URL.
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = safeFilename(word);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  try {
    await navigator.clipboard.writeText(shareUrl);
  } catch {
    // Download still succeeds when clipboard permissions are unavailable.
  }
};
