const HANDLES = new Set(["db", "tx"]);
const RUNS = new Set(["run", "all", "get", "values", "then"]);

function base(node) {
  let at = node;
  for (;;) {
    if (at.type === "CallExpression") at = at.callee;
    else if (at.type === "MemberExpression") at = at.object;
    else if (at.type === "ChainExpression") at = at.expression;
    else return at;
  }
}

function unrun(node) {
  if (node.type !== "CallExpression") return false;
  const root = base(node);
  if (root.type !== "Identifier" || !HANDLES.has(root.name)) return false;
  const callee = node.callee;
  const last = callee.type === "MemberExpression" && !callee.computed ? callee.property.name : null;
  return !RUNS.has(last);
}

const message = "A query built on db or tx does nothing until it ends with .run(), .all() or .get(), or is awaited outside write()";

export default {
  meta: { name: "queries" },
  rules: {
    "run-them": {
      create(context) {
        return {
          ExpressionStatement(node) {
            if (unrun(node.expression)) context.report({ node, message });
          },
          ArrowFunctionExpression(node) {
            if (node.body.type !== "BlockStatement" && unrun(node.body)) context.report({ node: node.body, message });
          },
        };
      },
    },
  },
};
