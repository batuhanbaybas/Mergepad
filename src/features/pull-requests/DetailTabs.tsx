import { useLineReview } from "@/shared/diff/comments/useLineReview";
import type { ReviewRepository } from "@/shared/diff/comments/types";
import { DiffViewer } from "@/shared/diff/DiffViewer";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/atoms/tabs";
import { CommentCard } from "./CommentCard";
import { Markdown } from "@/shared/markdown/Markdown";
import type { PullRequestDetail } from "./types";

interface Props {
  repository: ReviewRepository;
  detail: PullRequestDetail;
}

export function DetailTabs({ repository, detail }: Props) {
  const { description, files, comments, summary, diffRefs } = detail;
  const review = useLineReview(repository, {
    type: "pullRequest",
    number: summary.number,
    refs: diffRefs,
  });

  return (
    <Tabs defaultValue="description" className="min-h-0 flex-1 gap-2">
      <TabsList className="w-full">
        <TabsTrigger value="description">Description</TabsTrigger>
        <TabsTrigger value="files">Files ({files.length})</TabsTrigger>
        <TabsTrigger value="comments">Comments ({comments.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="description" className="min-h-0 overflow-y-auto">
        {description ? (
          <Markdown text={description} />
        ) : (
          <p className="text-sm text-muted-foreground">No description.</p>
        )}
      </TabsContent>
      <TabsContent value="files" className="flex min-h-0 flex-col gap-2">
        {files.length === 0 && (
          <p className="text-sm text-muted-foreground">No changed files.</p>
        )}
        <DiffViewer files={files} review={review} />
      </TabsContent>
      <TabsContent
        value="comments"
        className="flex min-h-0 flex-col gap-2 overflow-y-auto"
      >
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
