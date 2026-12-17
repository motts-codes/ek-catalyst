import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { cache } from 'react';

import { client } from '~/client';
import { PricingFragment } from '~/client/fragments/pricing';
import { FragmentOf, graphql, ResultOf, VariablesOf } from '~/client/graphql';
import { revalidate } from '~/client/revalidate-target';
import { FeaturedProductsCarouselFragment } from '~/components/featured-products-carousel/fragment';
import { ProductVariantsInventoryFragment } from '~/components/product-variants-inventory/fragment';

import { ProductSchemaFragment } from './_components/product-schema/fragment';
import { ProductViewedFragment } from './_components/product-viewed/fragment';

const MultipleChoiceValueFragment = graphql(`
  fragment MultipleChoiceValueFragment on CatalogProductOptionValue {
    entityId
    label
    isDefault
    isSelected
    ... on SwatchOptionValue {
      __typename
      hexColors
      imageUrl(lossy: true, width: 150)
    }
    ... on ProductPickListOptionValue {
      __typename
      autoAdjustInventory
      linkedProduct {
        entityId
        inventory {
          isInStock
          isStockTracked
        }
      }
      defaultImage {
        altText
        url: urlTemplate(lossy: true)
      }
    }
  }
`);

// The API serves at most 50 values per page; options with more (the custom door's 4"-82" height
// list) are completed by getProduct through ProductOptionValuesQuery.
const MultipleChoiceFieldFragment = graphql(
  `
    fragment MultipleChoiceFieldFragment on MultipleChoiceOption {
      entityId
      displayName
      displayStyle
      isRequired
      isVariantOption
      values(first: 50) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          node {
            ...MultipleChoiceValueFragment
          }
        }
      }
    }
  `,
  [MultipleChoiceValueFragment],
);

const ProductOptionValuesQuery = graphql(
  `
    query ProductOptionValuesQuery($entityId: Int!, $after: String!) {
      site {
        product(entityId: $entityId) {
          productOptions(first: 50) {
            edges {
              node {
                entityId
                ... on MultipleChoiceOption {
                  values(first: 50, after: $after) {
                    pageInfo {
                      hasNextPage
                      endCursor
                    }
                    edges {
                      node {
                        ...MultipleChoiceValueFragment
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `,
  [MultipleChoiceValueFragment],
);

const CheckboxFieldFragment = graphql(`
  fragment CheckboxFieldFragment on CheckboxOption {
    entityId
    isRequired
    displayName
    checkedByDefault
    label
    checkedOptionValueEntityId
    uncheckedOptionValueEntityId
  }
`);

const NumberFieldFragment = graphql(`
  fragment NumberFieldFragment on NumberFieldOption {
    entityId
    displayName
    isRequired
    defaultNumber: defaultValue
    highest
    isIntegerOnly
    limitNumberBy
    lowest
  }
`);

const TextFieldFragment = graphql(`
  fragment TextFieldFragment on TextFieldOption {
    entityId
    displayName
    isRequired
    defaultText: defaultValue
    maxLength
    minLength
  }
`);

const MultiLineTextFieldFragment = graphql(`
  fragment MultiLineTextFieldFragment on MultiLineTextFieldOption {
    entityId
    displayName
    isRequired
    defaultText: defaultValue
    maxLength
    minLength
    maxLines
  }
`);

const DateFieldFragment = graphql(`
  fragment DateFieldFragment on DateFieldOption {
    entityId
    displayName
    isRequired
    defaultDate: defaultValue
    earliest
    latest
    limitDateBy
  }
`);

export const ProductOptionsFragment = graphql(
  `
    fragment ProductOptionsFragment on Product {
      entityId
      productOptions(first: 50) {
        edges {
          node {
            __typename
            entityId
            displayName
            isRequired
            ...MultipleChoiceFieldFragment
            ...CheckboxFieldFragment
            ...NumberFieldFragment
            ...TextFieldFragment
            ...MultiLineTextFieldFragment
            ...DateFieldFragment
          }
        }
      }
    }
  `,
  [
    MultipleChoiceFieldFragment,
    CheckboxFieldFragment,
    NumberFieldFragment,
    TextFieldFragment,
    MultiLineTextFieldFragment,
    DateFieldFragment,
  ],
);

const ProductPageMetadataQuery = graphql(`
  query ProductPageMetadataQuery($entityId: Int!) {
    site {
      product(entityId: $entityId) {
        name
        path
        defaultImage {
          altText
          url: urlTemplate(lossy: true)
        }
        seo {
          pageTitle
          metaDescription
          metaKeywords
        }
        path
        plainTextDescription(characterLimit: 1200)
      }
    }
  }
`);

export const getProductPageMetadata = cache(
  async (entityId: number, customerAccessToken?: string) => {
    const { data } = await client.fetch({
      document: ProductPageMetadataQuery,
      variables: { entityId },
      customerAccessToken,
      fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
    });

    return data.site.product;
  },
);

const ProductQuery = graphql(
  `
    query ProductQuery($entityId: Int!) {
      site {
        settings {
          reviews {
            enabled
          }
          display {
            showProductRating
          }
          tax {
            pdp
          }
        }
        product(entityId: $entityId) {
          entityId
          name
          description
          path
          brand {
            name
            path
          }
          reviewSummary {
            averageRating
            numberOfReviews
          }
          categories(first: 10) {
            edges {
              node {
                breadcrumbs(depth: 5) {
                  edges {
                    node {
                      name
                      path
                      entityId
                    }
                  }
                }
              }
            }
          }
          # All variants with the option values that compose each one — used to build the
          # width->available-heights map for dependent option filtering (e.g. Windows). The sku
          # lets lib/products/hidden-variants.ts drop variants this storefront does not sell.
          variants(first: 250) {
            edges {
              node {
                entityId
                sku
                isPurchasable
                productOptions {
                  edges {
                    node {
                      __typename
                      entityId
                      displayName
                      ... on MultipleChoiceOption {
                        values {
                          edges {
                            node {
                              entityId
                              label
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
          description
          # first: 50 (the API max) — without an explicit page size this defaults to 10, and
          # products with >10 custom fields would drop __fulfillment / __is_* flags off the end.
          customFields(first: 50) {
            edges {
              node {
                name
                value
              }
            }
          }
          # Features grid (headline + description + feature cells), stored as one JSON metafield.
          featuresMetafield: metafields(namespace: "features", keys: ["grid"], first: 1) {
            edges {
              node {
                value
              }
            }
          }
          # FAQ (headline + Q/A items), stored as one JSON metafield.
          faqMetafield: metafields(namespace: "faq", keys: ["list"], first: 1) {
            edges {
              node {
                value
              }
            }
          }
          # Product Information > Features list (col 1). Separate from features/grid (image cards).
          productInfoFeaturesMetafield: metafields(
            namespace: "product_info"
            keys: ["features"]
            first: 1
          ) {
            edges {
              node {
                value
              }
            }
          }
          ...ProductOptionsFragment
        }
      }
    }
  `,
  [ProductOptionsFragment],
);

type ProductSite = ResultOf<typeof ProductQuery>['site'];
type MultipleChoiceValues = FragmentOf<typeof MultipleChoiceFieldFragment>['values'];

// Fetch the remaining pages of every multiple-choice option that has more than 50 values and
// append them in place, so the form sees the full list. One extra request per 50 values.
async function completeOptionValues(
  site: ProductSite,
  entityId: number,
  customerAccessToken?: string,
): Promise<void> {
  const options = site.product?.productOptions.edges ?? [];
  const partial = options
    .map((edge) => edge.node)
    .filter(
      (node): node is typeof node & { values: MultipleChoiceValues } =>
        'values' in node && node.values.pageInfo.hasNextPage,
    );

  await Promise.all(
    partial.map(async ({ entityId: optionId, values }) => {
      let { hasNextPage, endCursor } = values.pageInfo;

      while (hasNextPage && endCursor) {
        // Pages are sequential by nature: each request needs the previous page's cursor.
        // eslint-disable-next-line no-await-in-loop
        const { data } = await client.fetch({
          document: ProductOptionValuesQuery,
          variables: { entityId, after: endCursor },
          customerAccessToken,
          fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
        });

        const more = data.site.product?.productOptions.edges
          ?.map((edge) => edge.node)
          .find((node) => node.entityId === optionId);

        if (more == null || !('values' in more)) break;

        values.edges?.push(...(more.values.edges ?? []));
        ({ hasNextPage, endCursor } = more.values.pageInfo);
      }

      values.pageInfo.hasNextPage = false;
    }),
  );
}

export const getProduct = cache(async (entityId: number, customerAccessToken?: string) => {
  const { data } = await client.fetch({
    document: ProductQuery,
    variables: { entityId },
    customerAccessToken,
    fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
  });

  await completeOptionValues(data.site, entityId, customerAccessToken);

  return data.site;
});

// Every variant with what the structured data needs (components/seo + product-schema): its own
// sku, price, image, stock and the option values that compose it. Kept apart from ProductQuery so
// the page's main query stays within the API's complexity budget; only fetched for products with
// more than one variant.
const ProductVariantsSchemaQuery = graphql(`
  query ProductVariantsSchemaQuery($entityId: Int!) {
    site {
      product(entityId: $entityId) {
        variants(first: 250) {
          edges {
            node {
              entityId
              sku
              isPurchasable
              prices {
                price {
                  value
                  currencyCode
                }
              }
              defaultImage {
                url: urlTemplate(lossy: true)
              }
              inventory {
                isInStock
              }
              productOptions {
                edges {
                  node {
                    entityId
                    displayName
                    ... on MultipleChoiceOption {
                      values {
                        edges {
                          node {
                            entityId
                            label
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

export const getProductVariantsForSchema = cache(
  async (entityId: number, customerAccessToken?: string) => {
    const { data } = await client.fetch({
      document: ProductVariantsSchemaQuery,
      variables: { entityId },
      customerAccessToken,
      fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
    });

    return removeEdgesAndNodes(data.site.product?.variants ?? { edges: [] }).map((variant) => ({
      entityId: variant.entityId,
      sku: variant.sku,
      isPurchasable: variant.isPurchasable,
      price: variant.prices?.price ?? null,
      image: variant.defaultImage?.url ?? null,
      inStock: variant.inventory?.isInStock ?? null,
      options: removeEdgesAndNodes(variant.productOptions).flatMap((option) =>
        'values' in option
          ? removeEdgesAndNodes(option.values).map((value) => ({
              optionId: option.entityId,
              optionName: option.displayName,
              valueId: value.entityId,
              label: value.label,
            }))
          : [],
      ),
    }));
  },
);

export type SchemaVariant = Awaited<ReturnType<typeof getProductVariantsForSchema>>[number];

const StreamableProductVariantInventoryBySkuQuery = graphql(`
  query ProductVariantBySkuQuery($productId: Int!, $sku: String!) {
    site {
      product(entityId: $productId) {
        variants(skus: [$sku]) {
          edges {
            node {
              id
              entityId
              sku
              inventory {
                aggregated {
                  availableToSell
                  warningLevel
                  availableOnHand
                  availableForBackorder
                  unlimitedBackorder
                }
                byLocation {
                  edges {
                    node {
                      locationEntityId
                      backorderMessage
                    }
                  }
                }
                isInStock
              }
            }
          }
        }
      }
    }
  }
`);

type VariantInventoryVariables = VariablesOf<typeof StreamableProductVariantInventoryBySkuQuery>;

export const getStreamableProductVariantInventory = cache(
  async (variables: VariantInventoryVariables, customerAccessToken?: string) => {
    const { data } = await client.fetch({
      document: StreamableProductVariantInventoryBySkuQuery,
      variables,
      customerAccessToken,
      fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate: 60 } },
    });

    return data.site.product?.variants;
  },
);

const StreamableProductQuery = graphql(
  `
    query StreamableProductQuery(
      $entityId: Int!
      $optionValueIds: [OptionValueId!]
      $useDefaultOptionSelections: Boolean
    ) {
      site {
        product(
          entityId: $entityId
          optionValueIds: $optionValueIds
          useDefaultOptionSelections: $useDefaultOptionSelections
        ) {
          entityId
          images(first: 12) {
            pageInfo {
              hasNextPage
              endCursor
            }
            edges {
              node {
                altText
                url: urlTemplate(lossy: true)
                isDefault
              }
            }
          }
          defaultImage {
            altText
            url: urlTemplate(lossy: true)
          }
          sku
          weight {
            value
            unit
          }
          condition
          # first: 50 (the API max) — see the note on the other customFields block; the default
          # of 10 would drop spec rows / control fields on products with many custom fields.
          customFields(first: 50) {
            edges {
              node {
                entityId
                name
                value
              }
            }
          }
          minPurchaseQuantity
          maxPurchaseQuantity
          warranty
          ...ProductViewedFragment
          ...ProductSchemaFragment
        }
      }
    }
  `,
  [ProductViewedFragment, ProductSchemaFragment],
);

type Variables = VariablesOf<typeof StreamableProductQuery>;

export const getStreamableProduct = cache(
  async (variables: Variables, customerAccessToken?: string) => {
    const { data } = await client.fetch({
      document: StreamableProductQuery,
      variables,
      customerAccessToken,
      fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
    });

    return data.site.product;
  },
);

const StreamableProductInventoryQuery = graphql(
  `
    query StreamableProductInventoryQuery(
      $entityId: Int!
      $optionValueIds: [OptionValueId!]
      $useDefaultOptionSelections: Boolean
    ) {
      site {
        product(
          entityId: $entityId
          optionValueIds: $optionValueIds
          useDefaultOptionSelections: $useDefaultOptionSelections
        ) {
          sku
          inventory {
            hasVariantInventory
            isInStock
            aggregated {
              availableToSell
              warningLevel
              availableOnHand
              availableForBackorder
              unlimitedBackorder
            }
          }
          availabilityV2 {
            status
          }
          ...ProductVariantsInventoryFragment
        }
      }
    }
  `,
  [ProductVariantsInventoryFragment],
);

type ProductInventoryVariables = VariablesOf<typeof StreamableProductInventoryQuery>;

export const getStreamableProductInventory = cache(
  async (variables: ProductInventoryVariables, customerAccessToken?: string) => {
    const { data } = await client.fetch({
      document: StreamableProductInventoryQuery,
      variables,
      customerAccessToken,
      fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate: 60 } },
    });

    return data.site.product;
  },
);

// Fields that require currencyCode as a query variable
// Separated from the rest to cache separately
const ProductPricingAndRelatedProductsQuery = graphql(
  `
    query ProductPricingAndRelatedProductsQuery(
      $entityId: Int!
      $optionValueIds: [OptionValueId!]
      $useDefaultOptionSelections: Boolean
      $currencyCode: currencyCode
    ) {
      site {
        product(
          entityId: $entityId
          optionValueIds: $optionValueIds
          useDefaultOptionSelections: $useDefaultOptionSelections
        ) {
          ...PricingFragment
          relatedProducts(first: 8) {
            edges {
              node {
                ...FeaturedProductsCarouselFragment
              }
            }
          }
        }
      }
    }
  `,
  [PricingFragment, FeaturedProductsCarouselFragment],
);

export const getProductPricingAndRelatedProducts = cache(
  async (variables: Variables, customerAccessToken?: string) => {
    const { data } = await client.fetch({
      document: ProductPricingAndRelatedProductsQuery,
      variables,
      customerAccessToken,
      fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
    });

    return data.site.product;
  },
);

const InventorySettingsQuery = graphql(`
  query InventorySettingsQuery {
    site {
      settings {
        inventory {
          defaultOutOfStockMessage
          showOutOfStockMessage
          stockLevelDisplay
          showBackorderAvailabilityPrompt
          backorderAvailabilityPrompt
          showQuantityOnBackorder
          showBackorderMessage
        }
      }
    }
  }
`);

export const getStreamableInventorySettingsQuery = cache(async (customerAccessToken?: string) => {
  const { data } = await client.fetch({
    document: InventorySettingsQuery,
    customerAccessToken,
    fetchOptions: customerAccessToken ? { cache: 'no-store' } : { next: { revalidate } },
  });

  return data.site.settings?.inventory;
});
