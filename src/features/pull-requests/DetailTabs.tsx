import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/atoms/button";
import { ChangeStats } from "@/shared/diff/ChangeStats";
import { useLineReview } from "@/shared/diff/comments/useLineReview";
import type { ReviewRepository } from "@/shared/diff/comments/types";
import { DiffViewer } from "@/shared/diff/DiffViewer";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/atoms/tabs";
import { Conversation } from "./Conversation";
import { MergeBox, type Outcome } from "./MergeBox";
import { ReviewPanel } from "./ReviewPanel";
import { reviewService, type Verdict } from "./reviewService";
import { Markdown } from "@/shared/markdown/Markdown";
import type { PullRequestDetail } from "./types";

interface Props {
  repository: ReviewRepository;
  detail: PullRequestDetail;
  onEnded?: (outcome: Outcome) => void;
  onReviewed?: () => void;
}

export function DetailTabs(props: Props) {
  const { repository, detail, onEnded, onReviewed } = props;
  const { description, files, comments, summary, diffRefs } = detail;
  const review = useLineReview(repository, {
    type: "pullRequest",
    number: summary.number,
    refs: diffRefs,
  });

  const [tab, setTab] = useState("description");
  const [showComments, setShowComments] = useState(0);
  const lineComments = review.comments.length;
  const [reviewing, setReviewing] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const client = useQueryClient();
  const { provider, id } = repository;
  const refresh = () =>
    client.invalidateQueries({
      queryKey: ["pullRequests", provider, id, summary.number],
    });

  async function comment(body: string) {
    await reviewService.comment(repository, summary.number, body);
    await refresh();
  }

  async function submit(verdict: Verdict, body: string) {
    // Without the revision that was read, a verdict cannot be given.
    if (!diffRefs) throw { kind: "rejected" };
    const { head } = diffRefs;
    await reviewService.submit(repository, summary.number, head, verdict, body);
    // A comment leaves the review still asked for.
    if (verdict !== "comment") onReviewed?.();
    await refresh();
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        // Coming back to the files must not jump to a comment again.
        if (next !== "files") setShowComments(0);
        setTab(next);
      }}
      className="min-h-0 flex-1 gap-2"
    >
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <ChangeStats
          files={files}
          comments={lineComments}
          onShowComments={() => {
            setTab("files");
            setShowComments((count) => count + 1);
          }}
        />
        <Button
          type="button"
          size="sm"
          className="ml-auto"
          disabled={!diffRefs || reviewing}
          onClick={() => setReviewing(true)}
        >
          Review changes
        </Button>
      </div>
      {reviewing && (
        <ReviewPanel
          provider={provider}
          onSubmit={submit}
          onClose={() => setReviewing(false)}
        />
      )}
      <MergeBox
        repository={repository}
        detail={detail}
        onEnded={onEnded}
      />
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
        <DiffViewer
          files={files}
          review={review}
          showComments={showComments}
        />
      </TabsContent>
      <TabsContent
        value="comments"
        className="flex min-h-0 flex-col gap-2 overflow-y-auto"
      >
        <Conversation
          comments={comments}
          destination={review.destination}
          draft={draft}
          onDraft={setDraft}
          onSend={comment}
        />
      </TabsContent>
    </Tabs>
  );
}
