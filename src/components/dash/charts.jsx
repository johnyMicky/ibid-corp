import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useI18n } from "@/lib/i18n";

const NAVY = "#14202D";
const RED = "#F23B3E";

export function StatusChart({ data }) {
  const { t } = useI18n();
  const rows = (data || []).map((item) => ({ ...item, label: t(`st.case.${item.status}`) }));
  return (
    <div className="h-[230px] w-full px-2 py-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 4, right: 8, bottom: 30, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 9, fill: "#64748b" }}
            interval={0}
            angle={-30}
            textAnchor="end"
            height={50}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#94a3b8" }} />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 3 }} />
          <Bar dataKey="count" fill={NAVY} radius={[2, 2, 0, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EnquiryChart({ data }) {
  const { t } = useI18n();
  const rows = (data || []).map((item) => ({ ...item, label: item.date.slice(5) }));
  return (
    <div className="h-[230px] w-full px-2 py-3">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 6, right: 12, bottom: 4, left: -22 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#64748b" }} minTickGap={12} />
          <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#94a3b8" }} />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 3 }} formatter={(value) => [value, t("dash.newEnquiries")]} />
          <Line type="monotone" dataKey="count" stroke={RED} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}