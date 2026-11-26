import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { GetOrdersDto } from './dto/get-orders.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  async getOrders(@Query() query: GetOrdersDto) {
    return this.ordersService.getOrders(query);
  }

  @Get('stats')
  async getStats() {
    return this.ordersService.getStats();
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  async syncFromShopify() {
    return this.ordersService.syncFromShopify();
  }

  @Get(':id')
  async getOrderById(@Param('id') id: string) {
    return this.ordersService.getOrderById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async createOrder(@Body() createOrderDto: CreateOrderDto) {
    return this.ordersService.createOrder(createOrderDto);
  }

  @Post(':id/fulfill')
  @HttpCode(HttpStatus.OK)
  async fulfillOrder(@Param('id') id: string) {
    return this.ordersService.updateFulfillmentStatus(id, 'FULFILLED');
  }

  @Patch(':id/fulfillment')
  @HttpCode(HttpStatus.OK)
  async updateFulfillmentStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.ordersService.updateFulfillmentStatus(id, status);
  }

  @Post(':id/fulfillment')
  @HttpCode(HttpStatus.OK)
  async postFulfillmentStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.ordersService.updateFulfillmentStatus(id, status);
  }

  @Patch(':id/financial-status')
  @HttpCode(HttpStatus.OK)
  async updateFinancialStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.ordersService.updateFinancialStatus(id, status);
  }

  @Post(':id/financial-status')
  @HttpCode(HttpStatus.OK)
  async postFinancialStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.ordersService.updateFinancialStatus(id, status);
  }
}
