import { PricingFragment } from '~/client/fragments/pricing';
import { graphql } from '~/client/graphql';

export const ProductCardFragment = graphql(
  `
    fragment ProductCardFragment on Product {
      entityId
      name
      # Cabinet cards show the SKU code ("B12 (RT1)") in a pill above the name; see the transformer.
      sku
      defaultImage {
        altText
        url: urlTemplate(lossy: true)
      }
      # A couple more photos so the card can show the next one on hover (the first is usually
      # the default image again).
      images(first: 3) {
        edges {
          node {
            altText
            url: urlTemplate(lossy: true)
            isDefault
          }
        }
      }
      path
      brand {
        name
        path
      }
      # Category paths decide the quote-only (countertop) CTA; see lib/countertops/quote-form.
      categories(first: 10) {
        edges {
          node {
            path
          }
        }
      }
      # Marketing-flag custom fields (__is_bestseller / __is_trending / __is_new) drive the card
      # badges. first: 50 (API max) so they aren't dropped on products with many custom fields.
      customFields(first: 50) {
        edges {
          node {
            name
            value
          }
        }
      }
      inventory {
        hasVariantInventory
        isInStock
        aggregated {
          availableForBackorder
          unlimitedBackorder
          availableOnHand
        }
      }
      reviewSummary {
        numberOfReviews
        averageRating
      }
      # Required options drive the card CTA: none -> one-click add-to-cart; one swatch option
      # with a few values -> swatches on the card; otherwise a "Choose size/finish/options" link.
      productOptions(first: 5) {
        edges {
          node {
            entityId
            displayName
            isRequired
            ... on MultipleChoiceOption {
              displayStyle
              # Every value: the cabinet lines' "Color" option runs to 24+ colours (50 is the API cap), and a value
              # the card has not seen cannot be followed by the collection page's finish pick.
              values(first: 50) {
                edges {
                  node {
                    __typename
                    entityId
                    label
                    isDefault
                    ... on SwatchOptionValue {
                      hexColors
                      imageUrl(width: 48)
                    }
                  }
                }
              }
            }
          }
        }
      }
      # Every variant (one per colour on the cabinet lines), with its own photo and price, so a
      # swatch chosen on the card — or the collection page's finish pick — can swap it in and the
      # add goes through only once the chosen variant is on screen.
      variants(first: 50) {
        edges {
          node {
            entityId
            sku
            isPurchasable
            defaultImage {
              altText
              url: urlTemplate(lossy: true)
            }
            variantPricesIncludingTax: prices(currencyCode: $currencyCode, includeTax: true) {
              price {
                value
                currencyCode
              }
              basePrice {
                value
                currencyCode
              }
              salePrice {
                value
                currencyCode
              }
            }
            variantPricesExcludingTax: prices(currencyCode: $currencyCode, includeTax: false) {
              price {
                value
                currencyCode
              }
              basePrice {
                value
                currencyCode
              }
              salePrice {
                value
                currencyCode
              }
            }
            options {
              edges {
                node {
                  entityId
                  values {
                    edges {
                      node {
                        entityId
                      }
                    }
                  }
                }
              }
            }
            inventory {
              byLocation {
                edges {
                  node {
                    locationEntityId
                    backorderMessage
                  }
                }
              }
            }
          }
        }
      }
      ...PricingFragment
    }
  `,
  [PricingFragment],
);
