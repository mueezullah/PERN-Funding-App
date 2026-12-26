import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Heart, MessageCircle } from 'lucide-react';
import { ImageWithFallback } from '../../../components/ImageWithFallback';

interface Campaign {
  id: number;
  title: string;
  description: string;
  media_url: string | null;
  current_amount: number | string;
  goal_amount: number | string;
  deadline: string;
  likes_count?: number;
  comments_count?: number;
  owner_name?: string;
}

export function Campaigns() {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_BASE_API_URL}/campaigns?page=1&limit=6&status=active`)
      .then((res) => res.ok ? res.json() : Promise.reject())
      .then((json) => setCampaigns(json.data?.campaigns || []))
      .catch(() => setCampaigns([]))
      .finally(() => setLoading(false));
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <section id="campaigns" className="py-24 px-4 sm:px-6 lg:px-8 bg-[#fff8dc]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-white text-amber-800 border border-amber-200">
            Featured Campaigns
          </span>
          <h2 className="text-4xl lg:text-5xl mt-4 mb-6 font-extrabold text-slate-900 tracking-tight">
            Discover <span className="text-fund-yellow-deep">Amazing Projects</span>
          </h2>
          <p className="text-xl text-slate-600 leading-relaxed">
            Explore active campaigns currently created on FundME and support a project you believe in.
          </p>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-[390px] animate-pulse rounded-2xl border border-amber-100 bg-white" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-amber-300 bg-white px-8 py-14 text-center">
            <h3 className="text-xl font-bold text-slate-950">No active campaigns yet</h3>
            <p className="mt-3 text-slate-600">Create the first campaign and start building support from the community.</p>
            <button onClick={() => navigate("/signup")} className="mt-6 rounded-full bg-fund-yellow px-6 py-3 font-bold text-slate-950 hover:bg-fund-yellow-hover">
              Create a campaign
            </button>
          </div>
        ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {campaigns.map((campaign) => {
            const raised = Number(campaign.current_amount || 0);
            const goal = Number(campaign.goal_amount || 0);
            const progressPercentage = goal > 0 ? (raised / goal) * 100 : 0;
            const daysLeft = Math.max(0, Math.ceil((new Date(campaign.deadline).getTime() - Date.now()) / 86400000));

            return (
              <div
                key={campaign.id}
                className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl border border-amber-100 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between"
              >
                <div>
                  {/* Campaign Image */}
                  <div className="relative overflow-hidden h-52">
                    <ImageWithFallback
                      src={campaign.media_url || ''}
                      alt={campaign.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-4 left-4">
                      <span className="px-3 py-1 bg-slate-950/85 backdrop-blur-md rounded-full text-xs font-semibold text-fund-yellow shadow-sm">
                        Active
                      </span>
                    </div>
                  </div>

                  {/* Campaign Content */}
                  <div className="p-6 space-y-4">
                    <h3 className="text-lg font-bold text-slate-900 line-clamp-2 group-hover:text-fund-yellow-deep transition-colors">
                      {campaign.title}
                    </h3>
                    <p className="text-slate-600 text-sm line-clamp-2 leading-relaxed">
                      {campaign.description}
                    </p>

                    {/* Progress */}
                    <div className="space-y-2 pt-2">
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-fund-yellow h-2 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(progressPercentage, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-lg font-extrabold text-slate-900">
                          {formatCurrency(raised)}
                        </span>
                        <span className="text-xs text-slate-500">
                          of {formatCurrency(goal)}
                        </span>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Heart className="w-4 h-4 text-slate-400" />
                        <span>{campaign.likes_count || 0} likes</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Clock className="w-4 h-4 text-slate-400" />
                        <span>{daysLeft} days left</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <MessageCircle className="w-4 h-4 text-slate-400" />
                        <span>{campaign.comments_count || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CTA Button */}
                <div className="px-6 pb-6">
                  <button
                    onClick={() => navigate(`/campaigns/${campaign.id}`)}
                    className="w-full bg-fund-yellow hover:bg-fund-yellow-hover text-slate-950 py-2.5 rounded-full transition-all font-bold shadow-sm hover:shadow active:scale-95 text-sm"
                  >
                    Back This Project
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}

        {/* View All Button */}
        <div className="text-center mt-12">
          <button
            onClick={() => navigate("/feed")}
            className="text-base px-8 py-3 border-2 border-amber-300 bg-white rounded-full hover:border-fund-yellow-deep hover:text-fund-yellow-deep text-slate-700 transition-colors font-semibold"
          >
            View All Campaigns
          </button>
        </div>
      </div>
    </section>
  );
}