import { DiffFile } from "@/shared/diff/DiffFile";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/atoms/tabs";
import { CommentCard } from "./CommentCard";
import { Markdown } from "./Markdown";
import type { PullRequestDetail } from "./types";

export function DetailTabs({ detail }: { detail: PullRequestDetail }) {
  const { description, files, comments } = detail;

  return (
    <Tabs defaultValue="description" className="gap-3">
      <TabsList className="w-full">
        <TabsTrigger value="description">Description</TabsTrigger>
        <TabsTrigger value="files">Files ({files.length})</TabsTrigger>
        <TabsTrigger value="comments">Comments ({comments.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="description">
        {description ? (
          <Markdown text={description} />
        ) : (
          <p className="text-sm text-muted-foreground">No description.</p>
        )}
      </TabsContent>
      <TabsContent value="files" className="flex flex-col gap-2">
        {files.length === 0 && (
          <p className="text-sm text-muted-foreground">No changed files.</p>
        )}
        {files.map((file) => (
          <DiffFile key={file.path} file={file} />
        ))}
      </TabsContent>
      <TabsContent value="comments" className="flex flex-col gap-2">
        {comments.length === 0 && (
          <p className="text-sm text-muted-foreground">No comments yet.</p>
        )}
        {comments.map((comment, index) => (
          <CommentCard key={index} comment={comment} />
        ))}
      </TabsContent>
    </Tabs>
  );
}
