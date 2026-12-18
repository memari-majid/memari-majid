import { PublicDemo } from "@/components/public-demo";
import { demoCatalog } from "@/lib/public-demo/catalog";
export default function DemoPage() { return <PublicDemo title={demoCatalog.title} subtitle={demoCatalog.subtitle} scope={demoCatalog.scope} guide={demoCatalog.guide} examples={demoCatalog.examples.map(({ id, label, context, sampleInput, takeaway, nextAction }) => ({ id, label, context, sampleInput, takeaway, nextAction }))} sources={demoCatalog.sources} />; }
