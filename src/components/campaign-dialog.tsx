import {
  BriefcaseBusiness,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  ExternalLink,
  Film,
  MapPin,
  Share2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Campaign } from "@/types/marketplace";
import { campaignBudget, campaignLocation } from "@/data/marketplace";
import { useMarketplaceAuth } from "@/lib/auth";

interface CampaignDetailDialogProps {
  campaign: Campaign | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CampaignDetailDialog({ campaign, open, onOpenChange }: CampaignDetailDialogProps) {
  const { openTargetPortalWithSSO } = useMarketplaceAuth();
  if (!campaign) return null;

  const handleApply = () => {
    onOpenChange(false);
    void openTargetPortalWithSSO("creator", `/campaigns/${campaign.id}/apply`);
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/campaigns?campaign=${encodeURIComponent(campaign.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${campaign.title} — ${campaign.business}`,
          text: campaign.description || "Check out this creator campaign opportunity.",
          url: shareUrl,
        });
        toast.success("Campaign link shared");
        return;
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
    }
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Campaign link copied to clipboard");
      } else {
        toast.error("Unable to share campaign link");
      }
    } catch {
      toast.error("Could not copy campaign link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-4 pr-8">
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand">
                <BriefcaseBusiness className="size-4" />
              </span>
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                {campaign.business} · {campaign.category}
              </p>
            </div>
            <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-bold text-success">
              Open for Applications
            </span>
          </div>
          <DialogTitle className="text-2xl font-bold font-display mt-2">
            {campaign.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Posted by {campaign.business}. Review brief deliverables and submit your pitch via
            Creator Hub.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-3">
          {/* Objective / Overview */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Campaign Objective
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {campaign.description ||
                "Looking for credible creators to produce high-impact regional content."}
            </p>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-border bg-secondary/50 p-4">
            <div>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CircleDollarSign className="size-3.5 text-brand" /> Budget
              </span>
              <strong className="mt-1 block text-sm font-display">
                {campaignBudget(campaign)}
              </strong>
            </div>

            <div>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="size-3.5 text-brand" /> Location
              </span>
              <strong className="mt-1 block text-sm font-display">
                {campaignLocation(campaign)}
              </strong>
            </div>

            <div>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock3 className="size-3.5 text-brand" /> Deadline
              </span>
              <strong className="mt-1 block text-sm font-display">
                {campaign.deadline || "Open"}
              </strong>
            </div>

            <div>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="size-3.5 text-brand" /> Creators
              </span>
              <strong className="mt-1 block text-sm font-display">
                {campaign.creators || 1} needed
              </strong>
            </div>
          </div>

          {/* Deliverables Spec */}
          <div className="rounded-lg border border-border p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Film className="size-3.5 text-brand" /> Deliverables Specification
            </h4>
            <p className="mt-2 text-sm font-medium text-foreground">
              {campaign.deliverables || "Short-form video content and social media coverage."}
            </p>
            {(campaign.platform || campaign.target_audience) && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                {campaign.platform && (
                  <span className="inline-flex items-center gap-1 rounded bg-secondary px-2.5 py-1">
                    <CheckCircle2 className="size-3 text-success" /> Platform: {campaign.platform}
                  </span>
                )}
                {campaign.target_audience && (
                  <span className="inline-flex items-center gap-1 rounded bg-secondary px-2.5 py-1">
                    <CheckCircle2 className="size-3 text-success" /> Audience:{" "}
                    {campaign.target_audience}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border pt-4 sm:space-x-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleShare()}
            className="w-full sm:w-auto"
          >
            <Share2 className="size-4" /> Share Brief
          </Button>
          <div className="flex w-full flex-col-reverse items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button size="default" onClick={handleApply} className="flex-1 sm:flex-initial">
              Apply via Creator Hub <ExternalLink className="size-4 ml-1" />
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
