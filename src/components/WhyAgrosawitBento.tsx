import { Droplets, Sprout, TrendingUp } from "lucide-react";
import { AGROSAWIT } from "@/data/agrosawit";
import { MediaSlot } from "./MediaSlot";

const CARD_ICONS = [Droplets, Sprout, TrendingUp];

export function WhyAgrosawitBento() {
  const [b1, b2, b3] = AGROSAWIT.bentoBenefits;

  return (
    <section
      id="tentang"
      className="bg-[#DCddd5] py-20 sm:py-28"
      aria-labelledby="why-heading"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto max-w-xl text-center">
          <h2
            id="why-heading"
            className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-medium tracking-[-0.025em] text-[#111210]"
          >
            Mengapa AGROSAWIT
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#42453E]">
            Dirancang untuk kebutuhan perkebunan kelapa sawit di lahan mineral
            maupun gambut: larut sempurna, cepat terserap, dan mendukung bobot
            tandan buah segar.
          </p>
        </div>

        {/* Clean 3x2 Grid: Uncaptioned Pure Photos Alternating With Open Light Tiles */}
        <div className="mt-12 grid grid-cols-1 gap-6 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3">
          <div className="aspect-[16/10] overflow-hidden rounded-[22px] bg-[#1D241C] sm:aspect-auto sm:h-[260px]">
            <MediaSlot
              imageSrc={AGROSAWIT.media.bentoPlantation.image}
              videoSrc={AGROSAWIT.media.bentoPlantation.video}
              alt={AGROSAWIT.media.bentoPlantation.alt}
              width={800}
              height={500}
              className="h-full w-full object-cover"
            />
          </div>

          <BenefitTile
            icon={CARD_ICONS[0]}
            title={b1.title}
            description={b1.description}
          />

          <div className="aspect-[16/10] overflow-hidden rounded-[22px] bg-[#1D241C] sm:aspect-auto sm:h-[260px]">
            <MediaSlot
              imageSrc={AGROSAWIT.media.bentoSoluble.image}
              videoSrc={AGROSAWIT.media.bentoSoluble.video}
              alt={AGROSAWIT.media.bentoSoluble.alt}
              width={800}
              height={500}
              className="h-full w-full object-cover"
            />
          </div>

          <BenefitTile
            icon={CARD_ICONS[1]}
            title={b2.title}
            description={b2.description}
          />

          <div className="aspect-[16/10] overflow-hidden rounded-[22px] bg-[#1D241C] sm:aspect-auto sm:h-[260px]">
            <MediaSlot
              imageSrc={AGROSAWIT.media.bentoHandsSoil.image}
              videoSrc={AGROSAWIT.media.bentoHandsSoil.video}
              alt={AGROSAWIT.media.bentoHandsSoil.alt}
              width={800}
              height={500}
              className="h-full w-full object-cover"
            />
          </div>

          <BenefitTile
            icon={CARD_ICONS[2]}
            title={b3.title}
            description={b3.description}
          />
        </div>
      </div>
    </section>
  );
}

function BenefitTile({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Droplets;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center rounded-[22px] bg-[#ECECE7] px-8 py-9 text-center sm:h-[260px]">
      <Icon
        className="mb-4 h-9 w-9 stroke-[1.35] text-[#4E6427]"
        aria-hidden="true"
      />
      <h3 className="font-display text-lg font-semibold tracking-tight text-[#111210]">
        {title}
      </h3>
      <p className="mt-2.5 max-w-[260px] text-xs leading-relaxed text-[#42453E] sm:text-[13px]">
        {description}
      </p>
    </div>
  );
}
