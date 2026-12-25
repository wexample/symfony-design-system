<?php

namespace Wexample\SymfonyDesignSystem\Tests\Unit\Twig;

use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Twig\Environment;
use Wexample\SymfonyDesignSystem\Twig\PaginationExtension;
use Wexample\SymfonyLoader\Rendering\RenderPass;
use Wexample\SymfonyLoader\Twig\ComponentsExtension;

/**
 * The numbers a pager shows: all of them while they fit, otherwise the first,
 * the last, the current one and its neighbours, an ellipsis (null) for each
 * gap — what the vue twin computes, counted from 1.
 */
class PaginationExtensionTest extends TestCase
{
    public function testEveryPageWhileTheyFit(): void
    {
        $this->assertSame([1, 2, 3, 4, 5, 6, 7], PaginationExtension::visiblePages(4, 7));
    }

    public function testAGapOnTheFarSide(): void
    {
        $this->assertSame([1, 2, 3, 4, null, 20], PaginationExtension::visiblePages(2, 20));
    }

    public function testAGapOnEachSide(): void
    {
        $this->assertSame([1, null, 8, 9, 10, 11, 12, null, 20], PaginationExtension::visiblePages(10, 20));
    }

    public function testTheLastPage(): void
    {
        $this->assertSame([1, null, 18, 19, 20], PaginationExtension::visiblePages(20, 20));
    }

    public function testNeverFewerThanFiveSlots(): void
    {
        $this->assertSame([1, null, 9, 10, 11, null, 20], PaginationExtension::visiblePages(10, 20, 3));
    }

    /**
     * Each link keeps the query — a search, a sort — and the parameters of
     * the route, which say whose list it is: a query written with the name of
     * one of them does not lead the links to another's.
     */
    public function testTheQueryDoesNotOverrideTheParametersOfTheRoute(): void
    {
        $request = Request::create('/organizations/12/members?id=99&search=ann');
        $request->attributes->set('_route', 'organization_members');
        $request->attributes->set('_route_params', ['id' => '12']);

        $parameters = $this->nextPageParameters($request);

        $this->assertSame('12', $parameters['id']);
        $this->assertSame('ann', $parameters['search']);
        $this->assertSame(2, $parameters['page']);
    }

    /**
     * What the link to the second page hands the router, on the first page of
     * three.
     */
    private function nextPageParameters(Request $request): array
    {
        $requestStack = new RequestStack();
        $requestStack->push($request);

        // An address made of its parameters, to read them back.
        $urlGenerator = $this->createStub(UrlGeneratorInterface::class);
        $urlGenerator->method('generate')->willReturnCallback(
            static fn (string $name, array $parameters = []): string => (string) json_encode($parameters)
        );

        // The component drawn as the one variable looked at.
        $components = $this->createStub(ComponentsExtension::class);
        $components->method('component')->willReturnCallback(
            static fn ($twig, $renderPass, string $path, array $options = [], array $templateVars = []): string => (string) $templateVars['next_href']
        );

        $pagination = new PaginationExtension($components, $requestStack, $urlGenerator)->getFunctions()[0]->getCallable();

        return json_decode(
            $pagination($this->createStub(Environment::class), ['render_pass' => $this->createStub(RenderPass::class)], 1, 3),
            true
        );
    }
}
