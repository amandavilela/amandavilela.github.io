"use strict";

const { OUTPUT_NAME } = require("../../scripts/og-images.cjs");

// Posts without a hand-made `open_graph.image` point at the OG image that
// scripts/og-images.cjs generates for them at build time.
module.exports = {
  eleventyComputed: {
    open_graph: (data) => {
      const isPost = data.page.inputPath.endsWith("/index.md");
      if (!isPost || data.open_graph?.image) return data.open_graph;
      return {
        ...data.open_graph,
        image: `blog/${data.page.fileSlug}/${OUTPUT_NAME}`,
      };
    },
  },
};
