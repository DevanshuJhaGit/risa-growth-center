import { runTool, declarations, type Proposal } from "../lib/tools";
(async () => {
  const props: Proposal[] = [];
  const log = (n: string, v: unknown) => console.log(n, JSON.stringify(v).slice(0, 160));
  log("calc", await runTool("calculate", { expression: "(2050-1925)/2050*100" }, "2025-04-20", props));
  log("calc bad", await runTool("calculate", { expression: "process.exit(1)" }, "2025-04-20", props));
  log("overview", await runTool("get_overview", {}, "2025-04-20", props));
  log("pre-event", await runTool("get_overview", { as_of: "2025-04-01" }, "2025-04-20", props));
  log("coverage", await runTool("data_coverage", {}, "2025-04-20", props));
  log("proposal", await runTool("propose_task", { title: "Reconfirm Paid", owner: "Nobody", deadline: "bad", campaign_id: "C02", notes: "n" }, "2025-04-20", props));
  log("task update, unknown id", await runTool("propose_task_update", { task_id: 999, status: "done", reason: "r" }, "2025-04-20", props));
  log("campaign update", await runTool("propose_campaign_update", { campaign_id: "C03", status: "paused", planned_budget_inr: 20000, reason: "stop verdict" }, "2025-04-20", props));
  log("campaign update, nothing valid", await runTool("propose_campaign_update", { campaign_id: "C03", status: "deleted", reason: "r" }, "2025-04-20", props));
  log("proposals collected", props);
  log("declarations no-arg", declarations.filter((d: any) => !d.parameters).map((d: any) => d.name));
})();
