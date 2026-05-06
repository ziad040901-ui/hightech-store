import ProductCard from "@/components/ProductCard";
import { products } from "@/lib/products";

export default function Promotion() {
  // Filtrer les produits en promotion (prix < 500€ pour l'exemple)
  const promotionProducts = products.filter(product => product.price < 500);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            🔥 Promotions
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Découvrez nos meilleures offres du moment
          </p>
        </div>

        {/* Promotion Banner */}
        <div className="bg-gradient-to-r from-red-500 to-pink-600 text-white rounded-lg p-6 mb-8">
          <h2 className="text-2xl font-bold mb-2">Offres Spéciales !</h2>
          <p className="text-lg">Jusqu'à -30% sur une sélection de produits</p>
        </div>

        {/* Products Grid */}
        {promotionProducts.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🏷️</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Aucune promotion disponible
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Revenez bientôt pour découvrir nos nouvelles offres
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {promotionProducts.map((product) => (
              <div key={product.id} className="relative">
                {/* Promotion Badge */}
                <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold z-10">
                  -20%
                </div>
                <ProductCard {...product} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}