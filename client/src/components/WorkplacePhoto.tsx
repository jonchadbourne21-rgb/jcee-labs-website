import "./workplace-photo.css";

export type WorkplaceScene = "home" | "solutions" | "products" | "work" | "about" | "contact" | "evidence" | "orders";

const photos: Record<WorkplaceScene, string> = {
  home: "home-team",
  solutions: "solutions-team",
  products: "products-team",
  work: "work-team",
  about: "about-team",
  contact: "contact-team",
  evidence: "solutions-team",
  orders: "products-team",
};

export default function WorkplacePhoto({ scene }: { scene: WorkplaceScene }) {
  return (
    <div className="workplace-photo" data-scene={scene} aria-hidden="true">
      <img
        src={`${import.meta.env.BASE_URL}brand/workplace/${photos[scene]}.webp`}
        alt=""
        width={1800}
        height={scene === "work" ? 1200 : 1013}
        decoding="async"
        fetchPriority={scene === "home" ? "high" : undefined}
      />
    </div>
  );
}
