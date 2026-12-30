import type { ReactNode } from "react";
import { Columns2, List, Monitor, Moon, Rows3, Sun, Users } from "lucide-react";
import { Card } from "@/components/ui/atoms/card";
import { Segmented } from "@/components/ui/atoms/segmented";
import { Switch } from "@/components/ui/atoms/switch";
import { useViewSettings } from "@/shared/diff/useViewSettings";
import { useGroupByAuthor } from "@/shared/grouping/useGroupByAuthor";
import { setTheme, useTheme, type Theme } from "@/shared/theme/theme";

function Row(props: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <span className="min-w-48 flex-1">
        <span className="block text-sm font-medium">{props.title}</span>
        <span className="block text-xs text-muted-foreground">
          {props.hint}
        </span>
      </span>
      {props.children}
    </div>
  );
}

/** How the app looks and how lists and diffs open. */
export function AppearanceSection() {
  const theme = useTheme();
  const [grouped, setGrouped] = useGroupByAuthor();
  const diff = useViewSettings();

  return (
    <Card className="gap-0 divide-y py-0">
      <Row title="Theme" hint="System follows your computer's setting.">
        <Segmented<Theme>
          label="Theme"
          value={theme}
          onChange={setTheme}
          options={[
            { value: "system", title: "System", icon: <Monitor /> },
            { value: "light", title: "Light", icon: <Sun /> },
            { value: "dark", title: "Dark", icon: <Moon /> },
          ]}
        />
      </Row>
      <Row title="Commit and request lists" hint="How they open.">
        <Segmented
          label="List layout"
          value={grouped ? "author" : "list"}
          onChange={(value) => setGrouped(value === "author")}
          options={[
            { value: "list", title: "List", icon: <List /> },
            { value: "author", title: "By author", icon: <Users /> },
          ]}
        />
      </Row>
      <Row title="Code changes" hint="How diffs are laid out.">
        <Segmented
          label="Diff layout"
          value={diff.mode}
          onChange={(mode) => diff.update({ mode })}
          options={[
            { value: "unified", title: "Unified", icon: <Rows3 /> },
            { value: "split", title: "Split", icon: <Columns2 /> },
          ]}
        />
      </Row>
      <Row title="Wrap long lines" hint="Instead of scrolling sideways.">
        <Switch
          aria-label="Wrap long lines"
          checked={diff.wrap}
          onCheckedChange={(wrap) => diff.update({ wrap })}
        />
      </Row>
    </Card>
  );
}
