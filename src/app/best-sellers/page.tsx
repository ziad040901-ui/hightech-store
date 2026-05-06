import ProductCard from "@/components/ProductCard";
import { products } from "@/lib/products";

export default function BestSellers() {
  // Sélectionner les best-sellers (par exemple les 6 premiers produits)
  const bestSellers = products.slice(0, 6);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            🏆 Best Sellers
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Les produits les plus populaires chez nos clients
          </p>
        </div>

        {/* Best Sellers Banner */}
        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-lg p-6 mb-8">
          <h2 className="text-2xl font-bold mb-2">Les Plus Vendus !</h2>
          <p className="text-lg">Découvrez ce que nos clients préfèrent</p>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {bestSellers.map((product, index) => (
            <div key={product.id} className="relative">
              {/* Best Seller Badge */}
              <div className="absolute top-2 right-2 bg-yellow-500 text-white px-2 py-1 rounded-full text-xs font-bold z-10">
                #{index + 1}
              </div>
              <ProductCard {...product} />
            </div>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12">
          <p className="text-gray-600 dark:text-gray-300 mb-4">
            Vous ne trouvez pas votre bonheur ?
          </p>
          <a
            href="/products"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            Voir tous nos produits
          </a>
        </div>
      </div>
    </div>
  );
}