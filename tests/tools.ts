import { runTool, declarations, type Proposal } from "../lib/tools";
(async () => {
  const props: Proposal[] = [];
  const log = (n: string, v: unknown) => console.log(n, JSON.stringify(v).slice(0, 160));
  log("calc", await runTool("calculate", { expression: "(2050-1925)/2050*100" }, "2025-04-20", props));
  log("calc bad", await runTool("calculate", { expression: "process.exit(1)" }, "2025-04-20", props));
  log("overview", await runTool("get_overview", {}, "2025-04-20", props));
  log("pre-event", await runTool("get_overview", { as_of: "2025-04-01" }, "2025-04-20", props));
  log("coverage", await runTool("data_coverage", {}, "2025-04-20", props));
  log("proposal", await runTool("propose_task", { title: "Reconfirm Paid", owner: "Nobody", deadline: "bad", notes: "n" }, "2025-04-20", props));
  log("proposals collected", props);
  log("declarations no-arg", declarations.filter((d: any) => !d.parameters).map((d: any) => d.name));
})();
