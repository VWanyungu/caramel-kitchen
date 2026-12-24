import {
  ChevronDown,
  ChevronUp,
  ThumbsDown,
  ThumbsUp,
  ArrowUpDown,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../auth/useAuth";
import { Button } from "./ui";

interface CommentReply {
  id: string;
  author: string;
  avatar: string;
  timestamp: string;
  text: string;
  upvotes: number;
  downvotes: number;
  userVote?: "up" | "down";
}

interface CommentItem {
  id: string;
  author: string;
  avatar: string;
  timestamp: string;
  text: string;
  upvotes: number;
  downvotes: number;
  userVote?: "up" | "down";
  replies: CommentReply[];
}

export function RecipeComments() {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [inputText, setInputText] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "top">("recent");
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [expandedReplies, setExpandedReplies] = useState<
    Record<string, boolean>
  >({});

  const totalCommentCount = comments.reduce(
    (acc, c) => acc + 1 + c.replies.length,
    0,
  );

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newComment: CommentItem = {
      id: `c_${Date.now()}`,
      author: user?.name || "You",
      avatar: user?.avatar_url || "",
      timestamp: "Just now",
      text: inputText.trim(),
      upvotes: 0,
      downvotes: 0,
      replies: [],
    };

    setComments([newComment, ...comments]);
    setInputText("");
  };

  const handleAddReply = (commentId: string) => {
    if (!replyText.trim()) return;

    const newReply: CommentReply = {
      id: `r_${Date.now()}`,
      author: user?.name || "You",
      avatar: user?.avatar_url || "",
      timestamp: "Just now",
      text: replyText.trim(),
      upvotes: 0,
      downvotes: 0,
    };

    setComments((prev) =>
      prev.map((c) => {
        if (c.id === commentId) {
          return {
            ...c,
            replies: [...c.replies, newReply],
          };
        }
        return c;
      }),
    );

    setExpandedReplies((prev) => ({ ...prev, [commentId]: true }));
    setReplyText("");
    setActiveReplyId(null);
  };

  const handleVoteComment = (commentId: string, type: "up" | "down") => {
    setComments((prev) =>
      prev.map((c) => {
        if (c.id !== commentId) return c;
        const currentVote = c.userVote;
        let up = c.upvotes;
        let down = c.downvotes;

        if (currentVote === type) {
          // undo vote
          if (type === "up") up--;
          if (type === "down") down--;
          return { ...c, upvotes: up, downvotes: down, userVote: undefined };
        } else {
          if (currentVote === "up") up--;
          if (currentVote === "down") down--;
          if (type === "up") up++;
          if (type === "down") down++;
          return { ...c, upvotes: up, downvotes: down, userVote: type };
        }
      }),
    );
  };

  const handleVoteReply = (
    commentId: string,
    replyId: string,
    type: "up" | "down",
  ) => {
    setComments((prev) =>
      prev.map((c) => {
        if (c.id !== commentId) return c;
        return {
          ...c,
          replies: c.replies.map((r) => {
            if (r.id !== replyId) return r;
            const currentVote = r.userVote;
            let up = r.upvotes;
            let down = r.downvotes;

            if (currentVote === type) {
              if (type === "up") up--;
              if (type === "down") down--;
              return {
                ...r,
                upvotes: up,
                downvotes: down,
                userVote: undefined,
              };
            } else {
              if (currentVote === "up") up--;
              if (currentVote === "down") down--;
              if (type === "up") up++;
              if (type === "down") down++;
              return { ...r, upvotes: up, downvotes: down, userVote: type };
            }
          }),
        };
      }),
    );
  };

  const toggleReplies = (commentId: string) => {
    setExpandedReplies((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  const sortedComments = [...comments].sort((a, b) => {
    if (sortBy === "top") {
      return b.upvotes - a.upvotes;
    }
    return 0; // Default chronological
  });

  const actionClass =
    "flex items-center gap-1.5 rounded py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-caramel";

  const avatar = (name: string, src: string | undefined, size: string) =>
    src ? (
      <img
        src={src}
        alt=""
        className={`${size} rounded-full object-cover shrink-0`}
      />
    ) : (
      <span
        aria-hidden
        className={`${size} flex shrink-0 items-center justify-center rounded-full bg-caramel/10 text-sm font-bold text-caramel`}
      >
        {name[0]?.toUpperCase()}
      </span>
    );

  const voteButtons = (
    item: CommentReply,
    onVote: (type: "up" | "down") => void,
  ) => (
    <>
      <button
        type="button"
        onClick={() => onVote("up")}
        aria-label={`Upvote, ${item.upvotes}`}
        aria-pressed={item.userVote === "up"}
        className={`${actionClass} ${item.userVote === "up" ? "text-caramel font-bold" : "hover:text-caramel"}`}
      >
        <ThumbsUp
          size={14}
          className={item.userVote === "up" ? "fill-current" : ""}
        />
        <span>{item.upvotes}</span>
      </button>
      <button
        type="button"
        onClick={() => onVote("down")}
        aria-label={`Downvote, ${item.downvotes}`}
        aria-pressed={item.userVote === "down"}
        className={`${actionClass} ${item.userVote === "down" ? "text-ink font-bold" : "hover:text-ink"}`}
      >
        <ThumbsDown
          size={14}
          className={item.userVote === "down" ? "fill-current" : ""}
        />
        <span>{item.downvotes}</span>
      </button>
    </>
  );

  return (
    <section className="card mt-14 font-sans">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl font-bold text-ink">Comments</h2>
          <span className="bg-caramel/10 text-caramel text-xs font-bold px-2.5 py-0.5 rounded-full">
            {totalCommentCount}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSortBy(sortBy === "recent" ? "top" : "recent")}
          className={`${actionClass} text-xs font-semibold text-muted hover:text-ink`}
          aria-label={`Sort: ${sortBy === "recent" ? "Most Recent" : "Top Rated"}. Change sort order`}
        >
          <ArrowUpDown size={13} className="text-caramel" />
          <span>{sortBy === "recent" ? "Most Recent" : "Top Rated"}</span>
        </button>
      </div>

      {/* shortcut: no comments API yet, so comments live in memory only */}
      <form onSubmit={handleAddComment} className="space-y-3">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          aria-label="Your comment"
          placeholder="Share your mind..."
          rows={3}
          className="field resize-none leading-relaxed"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-subtle">
            Comments aren't saved yet and disappear when you leave this page.
          </p>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!inputText.trim()}
          >
            Post
          </Button>
        </div>
      </form>

      <div className="mt-8 space-y-8">
        {sortedComments.length === 0 && (
          <p className="text-sm text-muted">No comments yet.</p>
        )}
        {sortedComments.map((comment) => {
          const hasReplies = comment.replies.length > 0;
          const isRepliesExpanded = expandedReplies[comment.id] ?? true;

          return (
            <div key={comment.id} className="space-y-4">
              <div className="flex items-start gap-3.5">
                {avatar(comment.author, comment.avatar, "w-10 h-10")}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-ink">
                      {comment.author}
                    </span>
                    <span className="text-xs text-subtle">
                      {comment.timestamp}
                    </span>
                  </div>
                  <p className="text-sm text-muted leading-relaxed break-words">
                    {comment.text}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-muted">
                    {voteButtons(comment, (type) =>
                      handleVoteComment(comment.id, type),
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveReplyId(
                          activeReplyId === comment.id ? null : comment.id,
                        )
                      }
                      aria-expanded={activeReplyId === comment.id}
                      className={`${actionClass} hover:text-caramel`}
                    >
                      Reply
                    </button>
                    {hasReplies && (
                      <button
                        type="button"
                        onClick={() => toggleReplies(comment.id)}
                        aria-expanded={isRepliesExpanded}
                        className={`${actionClass} text-caramel font-bold hover:underline`}
                      >
                        <span>Replies ({comment.replies.length})</span>
                        {isRepliesExpanded ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {activeReplyId === comment.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddReply(comment.id);
                  }}
                  className="ml-6 sm:ml-12 flex items-center gap-2"
                >
                  <input
                    type="text"
                    autoFocus
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    aria-label={`Reply to ${comment.author}`}
                    placeholder={`Reply to ${comment.author}...`}
                    className="field min-w-0 flex-1"
                  />
                  <Button type="submit" variant="primary" size="sm">
                    Reply
                  </Button>
                </form>
              )}

              {hasReplies && isRepliesExpanded && (
                <div className="ml-5 sm:ml-6 pl-4 sm:pl-6 border-l border-line space-y-6">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="flex items-start gap-3">
                      {avatar(reply.author, reply.avatar, "w-8 h-8")}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-ink">
                            {reply.author}
                          </span>
                          <span className="text-[11px] text-subtle">
                            {reply.timestamp}
                          </span>
                        </div>
                        <p className="text-sm text-muted leading-relaxed break-words">
                          {reply.text}
                        </p>
                        <div className="flex items-center gap-4 text-xs font-semibold text-muted">
                          {voteButtons(reply, (type) =>
                            handleVoteReply(comment.id, reply.id, type),
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveReplyId(comment.id);
                              setReplyText(`@${reply.author} `);
                            }}
                            className={`${actionClass} hover:text-caramel`}
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
